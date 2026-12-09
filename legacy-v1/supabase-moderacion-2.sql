-- VocabMaster · Moderación v2: moderadores por correo + filtro de "sin sentido / sin relación"

-- 1. MODERADORES: correos que pueden borrar y aprobar palabras de cualquier clase
create table if not exists public.moderators (
  email text primary key check (email = lower(email))
);
alter table public.moderators enable row level security;
revoke all on public.moderators from anon, authenticated;   -- nadie lo lee ni lo cambia desde la app

insert into public.moderators (email) values ('gonzanavarreteredondo@gmail.com')
  on conflict do nothing;

create or replace function public.can_moderate()
returns boolean language sql stable security definer set search_path = '' as $$
  select public.is_admin()
      or exists (select 1 from public.moderators m where m.email = lower(coalesce(auth.jwt() ->> 'email', '')));
$$;
revoke execute on function public.can_moderate() from public, anon;
grant execute on function public.can_moderate() to authenticated;

-- 2. FILTRO AMPLIADO: además de palabrotas, manda a revisión lo que no tiene pinta de vocabulario
create or replace function public.vm_flag_item(p_class uuid, p_texts text[])
returns text language plpgsql stable security definer set search_path = '' as $$
declare
  t text; s text; joined text; tok text; hit text;
  sensitive_tokens text[] := array[
    'judio','judios','judia','judias','moros','gitano','gitanos','gitana','gitanas',
    'musulman','musulmanes','sionista','sionistas','franquista','fachas','terrorista','terroristas',
    'netanyahu','hitler','mussolini','stalin','putin','trump','sanchez','abascal','ayuso','feijoo','puigdemont',
    'jew','jews','muslim','muslims','gypsy','gypsies','terrorist','terrorists'];
  sensitive_stems text[] := array['judio','netanya','hitler','nazi','gitan','sionist','franquist','terroris','musulman','negrat'];
begin
  foreach t in array p_texts loop
    if t is null or t = '' then continue; end if;

    hit := public.vm_flag_text(t);                                   -- palabrotas (filtro anterior)
    if hit is not null then return hit; end if;

    if lower(t) ~ '(^|[^0-9])(69|420|666|88|1488)([^0-9]|$)' then return 'número de broma'; end if;
    if lower(t) ~ '(https?://|www\.|\.com|@[a-z0-9_]{3,})' then return 'enlace o mención'; end if;

    s := lower(t);
    s := translate(s, 'áàäâéèëêíìïîóòöôúùüûñç', 'aaaaeeeeiiiioooouuuunc');
    s := regexp_replace(s, '[^a-z]+', ' ', 'g');
    joined := replace(s, ' ', '');

    foreach tok in array regexp_split_to_array(trim(s), ' ') loop
      if tok = any (sensitive_tokens) then return 'tema delicado: ' || tok; end if;
      -- palabras pegadas sin sentido (p. ej. "raulbecasyjudios")
      if length(tok) >= 16 and tok !~ '(cion|ciones|mente|idad|idades|ation|ations|ment|ments|ness|ship|able|ible|ing|ado|ada|ados|adas|ido|ida|endo|ando|ario|aria|ico|ica|icos|icas|ics|ist|ists|ward|wards|ous|ive|ivo|iva|ista|ismo|ance|ence|ancia|encia|ally|ity|ities)$' then
        return 'palabras pegadas: ' || tok;
      end if;
    end loop;
    foreach tok in array sensitive_stems loop
      if position(tok in joined) > 0 then return 'tema delicado: ' || tok; end if;
    end loop;

    -- nombres de compañeros de la clase (burlas)
    if p_class is not null then
      select p.display_name into hit
        from public.class_members m join public.profiles p on p.id = m.user_id
       where m.class_id = p_class and p.display_name is not null and (
               (char_length(p.display_name) >= 4 and position(lower(p.display_name) in joined) > 0)
            or (char_length(p.display_name) < 4 and lower(p.display_name) = any (regexp_split_to_array(trim(s), ' '))))
       limit 1;
      if hit is not null then return 'nombre de compañero: ' || hit; end if;
    end if;
  end loop;

  -- mismo texto en palabra y traducción, o traducción vacía/1 letra
  if p_texts[1] is not null and p_texts[2] is not null
     and lower(trim(p_texts[1])) = lower(trim(p_texts[2])) and char_length(trim(p_texts[1])) > 3 then
    return 'palabra y traducción iguales';
  end if;
  return null;
end $$;
revoke execute on function public.vm_flag_item(uuid, text[]) from public, anon;

create or replace function public.vm_moderate_class_item()
returns trigger language plpgsql set search_path = '' as $$
declare hit text;
begin
  if (select public.can_moderate()) then
    if new.status is null then new.status := 'approved'; end if;
    return new;
  end if;
  hit := public.vm_flag_item(new.class_id, array[new.term, new.definition, new.topic, new.example]);
  if hit is not null then
    new.status := 'pending';
    new.flag_reason := hit;
  else
    new.status := 'approved';
    new.flag_reason := null;
  end if;
  return new;
end $$;

-- 3. PERMISOS: los moderadores ven pendientes, aprueban y borran en cualquier clase
drop policy if exists items_select on public.class_items;
create policy items_select on public.class_items for select to authenticated
  using ((select public.can_moderate())
         or ((select public.is_class_member(class_id)) and (status = 'approved' or created_by = (select auth.uid()))));
drop policy if exists items_update_admin on public.class_items;
create policy items_update_admin on public.class_items for update to authenticated
  using ((select public.can_moderate())) with check ((select public.can_moderate()));
drop policy if exists items_delete on public.class_items;
create policy items_delete on public.class_items for delete to authenticated
  using (created_by = (select auth.uid()) or (select public.can_moderate()));

-- 4. Revisar lo que ya hay (solo palabras de no-moderadores): lo marca como pendiente, no lo borra
update public.class_items i
   set status = 'pending',
       flag_reason = public.vm_flag_item(i.class_id, array[i.term, i.definition, i.topic, i.example])
 where i.status = 'approved'
   and not exists (select 1 from public.profiles p where p.id = i.created_by and p.role = 'admin')
   and public.vm_flag_item(i.class_id, array[i.term, i.definition, i.topic, i.example]) is not null;

select i.term, i.definition, i.topic, i.status, i.flag_reason from public.class_items i where i.status = 'pending';
