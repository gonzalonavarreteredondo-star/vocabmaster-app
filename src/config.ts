// Datos de marca y servicios. Cambiar el nombre de la app = cambiar APP_NAME.
export const APP_NAME = 'Spiki'
export const APP_TAGLINE = 'Inglés de verdad, palabra a palabra'

// La clave "publishable" de Supabase es pública por diseño: la seguridad está en las políticas RLS.
export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL ?? 'https://wkxilgkwtxdblyzkdrsf.supabase.co'
export const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_KEY ?? 'sb_publishable_Mk_nt4vyzHM69Ilq79NTyA_988EHlZq'

export const DAILY_GOAL_XP = 50
export const NEW_WORDS_PER_DAY = 10
export const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const
