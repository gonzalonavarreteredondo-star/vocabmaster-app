type AuthLikeError = { code?: string; message?: string; status?: number }

/** Traduce los errores de Supabase Auth a mensajes claros, de tú y en español. */
export const authMessage = (error: AuthLikeError): string => {
  const msg = (error.message ?? '').toLowerCase()
  const code = error.code ?? ''
  if (code === 'invalid_credentials' || msg.includes('invalid login credentials'))
    return 'El email o la contraseña no son correctos. Revisa que no haya erratas o usa “He olvidado mi contraseña”.'
  if (code === 'email_not_confirmed' || msg.includes('email not confirmed'))
    return 'Todavía no has confirmado tu email. Revisa tu correo (mira también en spam) y pulsa el enlace que te enviamos.'
  if (code === 'weak_password' || msg.includes('password should be') || msg.includes('weak'))
    return 'La contraseña es demasiado corta o débil. Usa al menos 8 caracteres.'
  if (code === 'user_already_exists' || msg.includes('already registered') || msg.includes('already been registered'))
    return 'Ya hay una cuenta con ese email. Prueba a entrar o a recuperar la contraseña.'
  if (code === 'email_address_invalid' || code === 'validation_failed' || msg.includes('invalid email') || msg.includes('unable to validate email'))
    return 'Ese email no parece válido. Revísalo, por favor.'
  if (code === 'over_request_rate_limit' || code === 'over_email_send_rate_limit' || error.status === 429 || msg.includes('rate limit') || msg.includes('seconds'))
    return 'Has probado demasiadas veces seguidas. Espera un minuto y vuelve a intentarlo.'
  if (code === 'signup_disabled') return 'Ahora mismo no se pueden crear cuentas nuevas. Prueba más tarde.'
  if (msg.includes('fetch') || msg.includes('network') || error.status === 0)
    return 'No hay conexión con el servidor. Comprueba tu internet e inténtalo de nuevo.'
  return 'Algo ha fallado y no hemos podido completarlo. Inténtalo de nuevo en un momento.'
}

export const MIN_PASSWORD = 8
export const isEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.trim())
