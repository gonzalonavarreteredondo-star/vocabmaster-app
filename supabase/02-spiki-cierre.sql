-- Spiki · migración 2 (EJECUTAR SOLO AL PASAR A SPIKI: la app v1 deja de poder sumar XP)
-- El navegador ya no puede escribir xp, streak, id ni username: solo award_xp() los cambia.
revoke update on public.profiles from authenticated;
grant update (display_name, stats, prefs, cefr_level, learning_goal, onboarding_completed)
  on public.profiles to authenticated;
