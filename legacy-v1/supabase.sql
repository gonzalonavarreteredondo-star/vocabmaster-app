-- =====================================================================
-- VocabMaster Ultra · Base de datos + seguridad (RLS) para Supabase
-- Pega TODO este archivo en Supabase → SQL Editor → New query → Run
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. PROFILES (un perfil por cuenta; rol 'admin' o 'guest')
-- ---------------------------------------------------------------------
create table public.profiles (
  id           uuid primary key references auth.users(id) on delete cascade,
  username     text unique not null check (char_length(username) between 2 and 40),
  display_name text,
  role         text not null default 'guest' check (role in ('admin', 'guest')),
  stats        jsonb not null default '{}'::jsonb,   -- rachas, récord, historial diario...
  prefs        jsonb not null default '{}'::jsonb,   -- tema oscuro, mute, dirección, modo...
  created_at   timestamptz not null default now()
);

-- ¿El usuario actual es admin? (security definer: evita bucles de RLS)
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

-- Crear el perfil automáticamente al registrarse
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  dname text := left(coalesce(nullif(trim(new.raw_user_meta_data->>'display_name'), ''),
                              split_part(new.email, '@', 1)), 30);
  uname text := lower(regexp_replace(dname, '\s+', '_', 'g'));
begin
  if char_length(uname) < 2 then uname := 'user'; end if;
  if exists (select 1 from public.profiles where username = uname) then
    uname := uname || '_' || substr(new.id::text, 1, 4);
  end if;
  insert into public.profiles (id, username, display_name) values (new.id, uname, dname);
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users for each row execute function public.handle_new_user();

-- updated_at automático
create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;

-- ---------------------------------------------------------------------
-- 2. FOLDERS (carpetas globales del admin + privadas de cada usuario)
-- ---------------------------------------------------------------------
create table public.folders (
  id         text primary key default gen_random_uuid()::text,
  owner_id   uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  name       text not null check (char_length(name) between 1 and 80),
  icon       text not null default '📁',
  lang       text not null default 'en-US',
  is_global  boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index folders_owner_idx on public.folders (owner_id);
create index folders_global_idx on public.folders (is_global);
create trigger folders_updated before update on public.folders
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- 3. WORDS (fichas léxicas)
-- ---------------------------------------------------------------------
create table public.words (
  id         text primary key default gen_random_uuid()::text,
  folder_id  text not null references public.folders(id) on delete cascade,
  owner_id   uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  term       text not null,
  definition text not null default '',
  ipa        text not null default '',
  pos        text not null default '',
  example    text not null default '',
  mnemonic   text not null default '',
  is_global  boolean not null default false,   -- se copia SIEMPRE de la carpeta (trigger)
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index words_folder_idx on public.words (folder_id);
create index words_owner_idx on public.words (owner_id);
create trigger words_updated before update on public.words
  for each row execute function public.set_updated_at();

-- words.is_global = folders.is_global (nadie puede falsearlo desde el navegador)
create or replace function public.sync_word_global()
returns trigger language plpgsql set search_path = '' as $$
declare f_global boolean;
begin
  select is_global into f_global from public.folders where id = new.folder_id;
  if f_global is null then raise exception 'Carpeta no encontrada o sin acceso'; end if;
  new.is_global := f_global;
  return new;
end $$;
create trigger words_sync_global before insert or update on public.words
  for each row execute function public.sync_word_global();

-- Si el admin convierte una carpeta en global/privada, sus palabras la siguen
create or replace function public.cascade_folder_global()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.is_global is distinct from old.is_global then
    update public.words set is_global = new.is_global where folder_id = new.id;
  end if;
  return new;
end $$;
create trigger folders_cascade_global after update of is_global on public.folders
  for each row execute function public.cascade_folder_global();

-- ---------------------------------------------------------------------
-- 4. USER_PROGRESS (SM-2, uno por usuario y palabra)
-- ---------------------------------------------------------------------
create table public.user_progress (
  user_id       uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  word_id       text not null references public.words(id) on delete cascade,
  interval_days integer not null default 0,
  ease          real    not null default 2.5,
  reps          integer not null default 0,
  due_date      bigint  not null default 0,      -- milisegundos (Date.now())
  mastered      boolean not null default false,
  updated_at    timestamptz not null default now(),
  primary key (user_id, word_id)
);
create index progress_word_idx on public.user_progress (word_id);
create trigger progress_updated before update on public.user_progress
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- 5. FAILED_WORDS (palabras falladas de cada usuario)
-- ---------------------------------------------------------------------
create table public.failed_words (
  user_id    uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  word_id    text not null references public.words(id) on delete cascade,
  fail_count integer not null default 1,
  updated_at timestamptz not null default now(),
  primary key (user_id, word_id)
);
create index failed_word_idx on public.failed_words (word_id);
create trigger failed_updated before update on public.failed_words
  for each row execute function public.set_updated_at();

-- =====================================================================
-- 6. SEGURIDAD: ROW LEVEL SECURITY
-- =====================================================================
alter table public.profiles      enable row level security;
alter table public.folders       enable row level security;
alter table public.words         enable row level security;
alter table public.user_progress enable row level security;
alter table public.failed_words  enable row level security;

-- Sin sesión iniciada no se toca nada
revoke all on public.profiles, public.folders, public.words,
              public.user_progress, public.failed_words from anon;

-- Exponer las tablas a la Data API para usuarios con sesión (los proyectos nuevos
-- de Supabase ya no lo hacen solos). Las políticas RLS de abajo siguen mandando.
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.folders, public.words,
      public.user_progress, public.failed_words to authenticated;
grant select, insert on public.profiles to authenticated;
grant execute on function public.is_admin() to authenticated;

-- PROFILES: ves el tuyo (el admin ve todos); editas el tuyo pero NUNCA tu rol
create policy profiles_select on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()));
create policy profiles_insert_self on public.profiles for insert to authenticated
  with check (id = (select auth.uid()) and role = 'guest');
create policy profiles_update_self on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
revoke update on public.profiles from authenticated;
grant update (display_name, stats, prefs) on public.profiles to authenticated;

-- FOLDERS: globales → todos leen, solo admin escribe · privadas → solo su dueño
create policy folders_select on public.folders for select to authenticated
  using (is_global or owner_id = (select auth.uid()));
create policy folders_insert on public.folders for insert to authenticated
  with check ((is_global and (select public.is_admin()))
           or (not is_global and owner_id = (select auth.uid())));
create policy folders_update on public.folders for update to authenticated
  using      ((is_global and (select public.is_admin())) or (not is_global and owner_id = (select auth.uid())))
  with check ((is_global and (select public.is_admin())) or (not is_global and owner_id = (select auth.uid())));
create policy folders_delete on public.folders for delete to authenticated
  using ((is_global and (select public.is_admin())) or (not is_global and owner_id = (select auth.uid())));

-- WORDS: mismas reglas; si es privada, la carpeta también tiene que ser tuya
create policy words_select on public.words for select to authenticated
  using (is_global or owner_id = (select auth.uid()));
create policy words_insert on public.words for insert to authenticated
  with check ((is_global and (select public.is_admin()))
           or (not is_global and owner_id = (select auth.uid())
               and exists (select 1 from public.folders f
                           where f.id = words.folder_id and f.owner_id = (select auth.uid()))));
create policy words_update on public.words for update to authenticated
  using ((is_global and (select public.is_admin())) or (not is_global and owner_id = (select auth.uid())))
  with check ((is_global and (select public.is_admin()))
           or (not is_global and owner_id = (select auth.uid())
               and exists (select 1 from public.folders f
                           where f.id = words.folder_id and f.owner_id = (select auth.uid()))));
create policy words_delete on public.words for delete to authenticated
  using ((is_global and (select public.is_admin())) or (not is_global and owner_id = (select auth.uid())));

-- PROGRESO SM-2 y FALLADAS: cada usuario solo lo suyo
create policy progress_own on public.user_progress for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy failed_own on public.failed_words for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- =====================================================================
-- 7. HACERTE ADMIN (ejecútalo DESPUÉS de registrarte en la app)
--    Quita los dos guiones de la línea "update" y pon tu email:
-- =====================================================================
-- update public.profiles set role = 'admin' where id = (select id from auth.users where email = 'TU_EMAIL@ejemplo.com');
-- select username, display_name, role from public.profiles;
