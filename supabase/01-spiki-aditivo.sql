-- Spiki · migración 1 (ADITIVA: no rompe la app v1 que sigue publicada)
-- Ejecutar en Supabase → SQL Editor.

-- 1) Tarjetas de repaso FSRS, una fila por usuario y palabra.
create table if not exists public.srs_cards (
  user_id    uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  word_id    text not null check (char_length(word_id) between 1 and 80),
  card       jsonb not null,
  fails      integer not null default 0 check (fails >= 0),
  updated_at timestamptz not null default now(),
  primary key (user_id, word_id)
);
create trigger srs_cards_updated before update on public.srs_cards
  for each row execute function public.set_updated_at();
alter table public.srs_cards enable row level security;
revoke all on public.srs_cards from anon;
grant select, insert, update, delete on public.srs_cards to authenticated;
create policy srs_own on public.srs_cards for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- 2) XP calculados en el servidor, con tope por llamada y por día.
create table if not exists public.xp_days (
  user_id uuid not null references public.profiles(id) on delete cascade,
  day     date not null,
  xp      integer not null default 0,
  primary key (user_id, day)
);
alter table public.xp_days enable row level security;
revoke all on public.xp_days from anon, authenticated;
grant select on public.xp_days to authenticated;
create policy xp_days_own on public.xp_days for select to authenticated
  using (user_id = (select auth.uid()));

create or replace function public.award_xp(p_amount integer)
returns json language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  today date := (now() at time zone 'Europe/Madrid')::date;
  amount integer := least(greatest(coalesce(p_amount, 0), 0), 30);  -- máx. 30 XP por acción
  daily_cap constant integer := 3000;
  already integer;
  last_day date;
  cur_streak integer;
begin
  if uid is null then raise exception 'not authenticated'; end if;
  select coalesce(xp, 0) into already from public.xp_days where user_id = uid and day = today;
  amount := least(amount, daily_cap - coalesce(already, 0));
  if amount <= 0 then
    return (select json_build_object('xp', xp, 'streak', streak) from public.profiles where id = uid);
  end if;

  select max(day) into last_day from public.xp_days where user_id = uid and day < today;
  insert into public.xp_days (user_id, day, xp) values (uid, today, amount)
    on conflict (user_id, day) do update set xp = public.xp_days.xp + excluded.xp;

  select streak into cur_streak from public.profiles where id = uid;
  if already is null then  -- primera actividad del día: actualizar racha
    cur_streak := case when last_day = today - 1 then coalesce(cur_streak, 0) + 1 else 1 end;
  end if;

  update public.profiles set xp = xp + amount, streak = cur_streak where id = uid;
  return (select json_build_object('xp', xp, 'streak', streak) from public.profiles where id = uid);
end $$;
revoke execute on function public.award_xp(integer) from public, anon;
grant execute on function public.award_xp(integer) to authenticated;

-- 3) Ranking de clase sin exponer perfiles completos.
create or replace function public.class_leaderboard(p_class uuid)
returns table (user_id uuid, display_name text, xp integer, week_xp integer)
language sql stable security definer set search_path = '' as $$
  select p.id, coalesce(p.display_name, p.username), p.xp,
         coalesce((select sum(d.xp)::integer from public.xp_days d
                   where d.user_id = p.id and d.day > current_date - 7), 0)
  from public.class_members m join public.profiles p on p.id = m.user_id
  where m.class_id = p_class and public.is_class_member(p_class)
  order by 4 desc, 3 desc;
$$;
revoke execute on function public.class_leaderboard(uuid) from public, anon;
grant execute on function public.class_leaderboard(uuid) to authenticated;
