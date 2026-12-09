-- Spiki · 03: chat de clase en tiempo real y moderación por el dueño de la clase.
-- Solo añade permisos y la publicación de realtime; no borra datos. Se puede ejecutar varias veces.

-- 1. Chat en tiempo real: los mensajes nuevos llegan sin recargar.
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'class_messages'
  ) then
    alter publication supabase_realtime add table public.class_messages;
  end if;
end $$;

-- 2. ¿Soy el dueño de esta clase?
create or replace function public.is_class_owner(cid uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.classes c where c.id = cid and c.owner_id = auth.uid());
$$;
revoke execute on function public.is_class_owner(uuid) from public, anon;
grant execute on function public.is_class_owner(uuid) to authenticated;

-- 3. El dueño de la clase ve las palabras pendientes, las aprueba y las borra (además de los moderadores).
drop policy if exists items_select on public.class_items;
create policy items_select on public.class_items for select to authenticated
  using ((select public.can_moderate())
         or (select public.is_class_owner(class_id))
         or ((select public.is_class_member(class_id)) and (status = 'approved' or created_by = (select auth.uid()))));

drop policy if exists items_update_admin on public.class_items;
create policy items_update_admin on public.class_items for update to authenticated
  using ((select public.can_moderate()) or (select public.is_class_owner(class_id)))
  with check ((select public.can_moderate()) or (select public.is_class_owner(class_id)));

drop policy if exists items_delete on public.class_items;
create policy items_delete on public.class_items for delete to authenticated
  using (created_by = (select auth.uid())
         or (select public.can_moderate())
         or (select public.is_class_owner(class_id)));
