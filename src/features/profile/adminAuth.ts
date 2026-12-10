// shortcut: comprobación en el navegador; con una contraseña corta el hash se puede adivinar.
// El panel solo puede tocar datos de este dispositivo. Para algo sensible, usar un rol en Supabase.
const EXPECTED = 'b2651fc0d93ec1f864705543ba576e17d029c5708c101f8a6a5afbe32053022f'

export const checkAdmin = async (user: string, password: string) => {
  const bytes = new TextEncoder().encode(`spiki-admin:${user}:${password}`)
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('') === EXPECTED
}
