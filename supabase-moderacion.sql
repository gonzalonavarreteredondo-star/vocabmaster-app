-- VocabMaster · Moderación de palabras de clase
-- Las palabras con términos indebidos quedan "pendientes" hasta que un admin las aprueba.

alter table public.class_items
  add column if not exists status text not null default 'approved' check (status in ('approved', 'pending')),
  add column if not exists flag_reason text;

-- ¿El texto contiene algo indebido? Devuelve la palabra detectada o null.
create or replace function public.vm_flag_text(t text)
returns text language plpgsql immutable set search_path = '' as $$
declare
  s text;
  joined text;
  tok text;
  bad_tokens text[] := array[
    -- español
    'porno','pornografia','sexo','follar','follando','follada','polla','pollas','coño','cono','chocho','tetas','teta',
    'puta','putas','puto','putos','putada','zorra','zorras','guarra','guarro','maricon','maricones','marica','bollera',
    'gilipollas','cabron','cabrona','cabrones','mierda','joder','jodido','jodida','imbecil','subnormal','retrasado',
    'mongolo','mamada','pajero','pajillero','corrida','cachondo','cachonda','nazi','nazis','hitler','negrata','sudaca',
    'violar','violacion','violador','pederasta','pedofilo','droga','cocaina','porro','porros',
    -- inglés
    'porn','porno','sex','sexy','fuck','fucking','fucker','shit','bitch','bitches','dick','cock','pussy','cunt','whore',
    'slut','nigger','nigga','faggot','fag','retard','asshole','bastard','boobs','tits','nude','nudes','blowjob','cum',
    'rape','rapist','pedophile','cocaine','weed'
  ];
  bad_stems text[] := array['porn','xvideo','xnxx','xhamster','onlyfan','hentai','brazzers','fuck','gilipoll','hijodeputa','hijaputa','nigg','fagg'];
begin
  if t is null or t = '' then return null; end if;
  s := lower(t);
  s := translate(s, 'áàäâéèëêíìïîóòöôúùüûñç@$0134578', 'aaaaeeeeiiiioooouuuuncasoieastb');
  s := regexp_replace(s, '[^a-z]+', ' ', 'g');
  s := regexp_replace(s, '([a-z])\1+', '\1', 'g');          -- "puuuta" -> "puta"
  joined := replace(s, ' ', '');                             -- "p o r n o" -> "porno"
  foreach tok in array bad_stems loop
    if position(regexp_replace(tok, '([a-z])\1+', '\1', 'g') in joined) > 0 then return tok; end if;
  end loop;
  foreach tok in array regexp_split_to_array(trim(s), ' ') loop
    if tok <> '' and tok = any (
         select regexp_replace(translate(b, 'ñ', 'n'), '([a-z])\1+', '\1', 'g') from unnest(bad_tokens) b) then
      return tok;
    end if;
  end loop;
  return null;
end $$;

-- Al añadir o editar: si no eres admin, el estado lo decide el filtro (no el navegador)
create or replace function public.vm_moderate_class_item()
returns trigger language plpgsql set search_path = '' as $$
declare hit text;
begin
  if (select public.is_admin()) then
    if new.status is null then new.status := 'approved'; end if;
    return new;
  end if;
  hit := coalesce(public.vm_flag_text(new.term), public.vm_flag_text(new.definition),
                  public.vm_flag_text(new.topic), public.vm_flag_text(new.example));
  if hit is not null then
    new.status := 'pending';
    new.flag_reason := hit;
  else
    new.status := 'approved';
    new.flag_reason := null;
  end if;
  return new;
end $$;

drop trigger if exists class_items_moderate on public.class_items;
create trigger class_items_moderate before insert or update on public.class_items
  for each row execute function public.vm_moderate_class_item();

-- Revisar lo que ya hay (p. ej. "Pornhub"): lo marca como pendiente, no lo borra
update public.class_items
  set status = 'pending',
      flag_reason = coalesce(public.vm_flag_text(term), public.vm_flag_text(definition), public.vm_flag_text(topic), public.vm_flag_text(example))
  where coalesce(public.vm_flag_text(term), public.vm_flag_text(definition), public.vm_flag_text(topic), public.vm_flag_text(example)) is not null;

-- Quién ve qué: aprobadas → los miembros · pendientes → solo quien la escribió y el admin
drop policy if exists items_select on public.class_items;
create policy items_select on public.class_items for select to authenticated
  using ((select public.is_admin())
         or ((select public.is_class_member(class_id)) and (status = 'approved' or created_by = (select auth.uid()))));

-- El admin aprueba (update) o rechaza (delete); cada uno puede borrar las suyas
drop policy if exists items_update_admin on public.class_items;
create policy items_update_admin on public.class_items for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
drop policy if exists items_delete on public.class_items;
create policy items_delete on public.class_items for delete to authenticated
  using (created_by = (select auth.uid()) or (select public.is_admin()));

-- El admin ve el nombre de cualquier clase (para el panel de revisión)
drop policy if exists classes_select on public.classes;
create policy classes_select on public.classes for select to authenticated
  using (owner_id = (select auth.uid()) or (select public.is_class_member(id)) or (select public.is_admin()));
