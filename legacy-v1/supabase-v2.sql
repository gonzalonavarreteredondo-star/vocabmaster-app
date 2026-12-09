-- VocabMaster Ultra v2 · onboarding, XP, progreso por item y clases
-- 0. Tablas de clases antiguas (estaban vacías y sin permisos): se recrean abajo
drop table if exists public.class_messages, public.class_items, public.class_members, public.classes cascade;

-- 1. PROFILES: columnas nuevas
alter table public.profiles
  add column if not exists cefr_level text,
  add column if not exists learning_goal text,
  add column if not exists onboarding_completed boolean not null default false,
  add column if not exists xp integer not null default 0,
  add column if not exists streak integer not null default 0;
revoke update on public.profiles from authenticated;
grant update (id, username, display_name, stats, prefs, cefr_level, learning_goal, onboarding_completed, xp, streak) on public.profiles to authenticated;

-- 2. USER_PROGRESS nuevo (el antiguo se guarda como user_progress_v1)
alter table if exists public.user_progress rename to user_progress_v1;
create table public.user_progress (
  user_id      uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  item_id      text not null,
  mastered     boolean not null default false,
  failed_count integer not null default 0,
  updated_at   timestamptz not null default now(),
  primary key (user_id, item_id)
);
create trigger progress2_updated before update on public.user_progress
  for each row execute function public.set_updated_at();
alter table public.user_progress enable row level security;
revoke all on public.user_progress from anon;
grant select, insert, update, delete on public.user_progress to authenticated;
create policy progress2_own on public.user_progress for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- 3. CLASES
create table public.classes (
  id          uuid primary key default gen_random_uuid(),
  code        text unique not null check (char_length(code) = 7),
  name        text not null check (char_length(name) between 1 and 80),
  description text not null default '',
  owner_id    uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  created_at  timestamptz not null default now()
);
create table public.class_members (
  class_id  uuid not null references public.classes(id) on delete cascade,
  user_id   uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (class_id, user_id)
);
create table public.class_items (
  id         uuid primary key default gen_random_uuid(),
  class_id   uuid not null references public.classes(id) on delete cascade,
  topic      text not null default '',
  item_type  text not null default 'vocab',
  term       text not null,
  definition text not null default '',
  pos        text not null default '',
  example    text not null default '',
  created_by uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);
create index class_items_class_idx on public.class_items (class_id);
create table public.class_messages (
  id          uuid primary key default gen_random_uuid(),
  class_id    uuid not null references public.classes(id) on delete cascade,
  user_id     uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  sender_name text not null default '',
  content     text not null check (char_length(content) between 1 and 1000),
  created_at  timestamptz not null default now()
);
create index class_messages_class_idx on public.class_messages (class_id, created_at);

create or replace function public.is_class_member(cid uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.class_members where class_id = cid and user_id = auth.uid());
$$;

-- Unirse con el código (sin poder ver la lista de clases de otros)
create or replace function public.join_class_by_code(p_code text)
returns setof public.classes language plpgsql security definer set search_path = '' as $$
declare c public.classes;
begin
  if auth.uid() is null then return; end if;
  select * into c from public.classes where code = upper(trim(p_code));
  if not found then return; end if;
  insert into public.class_members (class_id, user_id) values (c.id, auth.uid()) on conflict do nothing;
  return next c;
end $$;

alter table public.classes        enable row level security;
alter table public.class_members  enable row level security;
alter table public.class_items    enable row level security;
alter table public.class_messages enable row level security;
revoke all on public.classes, public.class_members, public.class_items, public.class_messages from anon;
grant select, insert, update, delete on public.classes, public.class_members, public.class_items, public.class_messages to authenticated;
revoke execute on function public.join_class_by_code(text) from public, anon;
grant execute on function public.is_class_member(uuid), public.join_class_by_code(text) to authenticated;

create policy classes_select on public.classes for select to authenticated
  using (owner_id = (select auth.uid()) or (select public.is_class_member(id)));
create policy classes_insert on public.classes for insert to authenticated
  with check (owner_id = (select auth.uid()));
create policy classes_update on public.classes for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy classes_delete on public.classes for delete to authenticated
  using (owner_id = (select auth.uid()));

create policy members_select on public.class_members for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_class_member(class_id)));
create policy members_insert_owner on public.class_members for insert to authenticated
  with check (user_id = (select auth.uid())
              and exists (select 1 from public.classes c where c.id = class_id and c.owner_id = (select auth.uid())));
create policy members_leave on public.class_members for delete to authenticated
  using (user_id = (select auth.uid()));

create policy items_select on public.class_items for select to authenticated
  using ((select public.is_class_member(class_id)));
create policy items_insert on public.class_items for insert to authenticated
  with check (created_by = (select auth.uid()) and (select public.is_class_member(class_id)));
create policy items_delete on public.class_items for delete to authenticated
  using (created_by = (select auth.uid()));

create policy messages_select on public.class_messages for select to authenticated
  using ((select public.is_class_member(class_id)));
create policy messages_insert on public.class_messages for insert to authenticated
  with check (user_id = (select auth.uid()) and (select public.is_class_member(class_id)));
create policy messages_delete on public.class_messages for delete to authenticated
  using (user_id = (select auth.uid()));
