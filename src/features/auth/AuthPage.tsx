import { ArrowRight, Eye, EyeOff, Loader2, MailCheck } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { Logo } from '../../components/Logo'
import { APP_TAGLINE } from '../../config'
import { supabase } from '../../lib/supabase'
import { authMessage, isEmail, MIN_PASSWORD } from './authErrors'

type Mode = 'signin' | 'signup' | 'forgot'
type Notice = { kind: 'info' | 'error'; text: string } | null

const TITLES: Record<Mode, string> = {
  signin: 'Entra a tu cuaderno',
  signup: 'Crea tu cuenta',
  forgot: 'Recupera tu contraseña',
}

const inputClass = 'min-h-12 w-full rounded-2xl border-2 border-ink bg-paper px-4 text-base'

export const AuthPage = () => {
  const navigate = useNavigate()
  const [mode, setMode] = useState<Mode>('signin')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<Notice>(null)

  const switchMode = (m: Mode) => {
    setMode(m)
    setNotice(null)
  }

  const goAfterLogin = async (userId: string) => {
    const { data } = await supabase.from('profiles').select('onboarding_completed').eq('id', userId).maybeSingle()
    navigate(data?.onboarding_completed ? '/' : '/bienvenida', { replace: true })
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setNotice(null)
    if (!isEmail(email)) return setNotice({ kind: 'error', text: 'Escribe un email válido, por ejemplo ana@correo.com.' })
    if (mode !== 'forgot' && password.length < MIN_PASSWORD)
      return setNotice({ kind: 'error', text: `La contraseña necesita al menos ${MIN_PASSWORD} caracteres.` })

    setBusy(true)
    try {
      const cleanEmail = email.trim()
      if (mode === 'signin') {
        const { data, error } = await supabase.auth.signInWithPassword({ email: cleanEmail, password })
        if (error) return setNotice({ kind: 'error', text: authMessage(error) })
        await goAfterLogin(data.user.id)
      } else if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: { data: { display_name: name.trim() || cleanEmail.split('@')[0] } },
        })
        if (error) return setNotice({ kind: 'error', text: authMessage(error) })
        // Con la confirmación de email activada, un email ya registrado devuelve un usuario sin identidades.
        if (data.user && data.user.identities?.length === 0)
          return setNotice({ kind: 'error', text: authMessage({ code: 'user_already_exists' }) })
        if (data.session) return await goAfterLogin(data.session.user.id)
        setNotice({
          kind: 'info',
          text: `Te hemos enviado un correo a ${cleanEmail}. Pulsa el enlace que contiene para confirmar tu cuenta y luego vuelve a entrar.`,
        })
        setMode('signin')
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
          redirectTo: window.location.origin + '/perfil',
        })
        if (error) return setNotice({ kind: 'error', text: authMessage(error) })
        setNotice({
          kind: 'info',
          text: 'Si existe una cuenta con ese email, te llegará un enlace para elegir una contraseña nueva. Mira también en spam.',
        })
      }
    } catch (err) {
      setNotice({ kind: 'error', text: authMessage(err as Error) })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[max(2rem,env(safe-area-inset-top))]">
      <header className="mb-6 text-center">
        <Logo size="lg" />
        <p className="hand mt-3 text-ink-soft">{APP_TAGLINE}</p>
      </header>

      <main className="card paper-ruled p-5">
        <h1 className="text-2xl font-black">{TITLES[mode]}</h1>

        {mode !== 'forgot' && (
          <div role="tablist" aria-label="Acceso" className="mt-4 grid grid-cols-2 gap-1 rounded-2xl bg-paper-2 p-1">
            {(['signin', 'signup'] as const).map((m) => (
              <button
                key={m}
                type="button"
                role="tab"
                aria-selected={mode === m}
                onClick={() => switchMode(m)}
                className={`min-h-11 rounded-xl font-semibold ${mode === m ? 'bg-mark-yellow text-[#1f2a44]' : 'text-ink-soft'}`}
              >
                {m === 'signin' ? 'Entrar' : 'Crear cuenta'}
              </button>
            ))}
          </div>
        )}

        <form onSubmit={submit} className="mt-4 space-y-4" noValidate>
          {mode === 'signup' && (
            <div>
              <label htmlFor="auth-name" className="mb-1 block font-semibold">
                ¿Cómo te llamas? <span className="font-normal text-ink-faint">(opcional)</span>
              </label>
              <input
                id="auth-name"
                className={inputClass}
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="given-name"
                maxLength={40}
              />
            </div>
          )}

          <div>
            <label htmlFor="auth-email" className="mb-1 block font-semibold">
              Email
            </label>
            <input
              id="auth-email"
              type="email"
              inputMode="email"
              className={inputClass}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
              required
            />
          </div>

          {mode !== 'forgot' && (
            <div>
              <label htmlFor="auth-password" className="mb-1 block font-semibold">
                Contraseña
              </label>
              <div className="relative">
                <input
                  id="auth-password"
                  type={showPw ? 'text' : 'password'}
                  className={`${inputClass} pr-14`}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                  autoCapitalize="off"
                  autoCorrect="off"
                  spellCheck={false}
                  aria-describedby={mode === 'signup' ? 'pw-help' : undefined}
                  required
                />
                <button
                  type="button"
                  className="absolute right-1 top-1/2 grid size-11 -translate-y-1/2 place-items-center"
                  onClick={() => setShowPw((v) => !v)}
                  aria-label={showPw ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  aria-pressed={showPw}
                >
                  {showPw ? <EyeOff className="size-5" aria-hidden /> : <Eye className="size-5" aria-hidden />}
                </button>
              </div>
              {mode === 'signup' && (
                <p id="pw-help" className="mt-1 text-sm text-ink-soft">
                  Mínimo {MIN_PASSWORD} caracteres.
                </p>
              )}
            </div>
          )}

          <div aria-live="polite">
            {notice && (
              <p
                role={notice.kind === 'error' ? 'alert' : 'status'}
                className={`flex gap-2 rounded-2xl border-2 p-3 ${
                  notice.kind === 'error' ? 'border-bad text-bad' : 'border-ok bg-mark-green/30 text-ink'
                }`}
              >
                {notice.kind === 'info' && <MailCheck className="mt-0.5 size-5 shrink-0" aria-hidden />}
                <span>{notice.kind === 'error' ? `Ojo: ${notice.text}` : notice.text}</span>
              </p>
            )}
          </div>

          <button type="submit" className="btn btn-primary w-full" disabled={busy}>
            {busy && <Loader2 className="size-5 animate-spin" aria-hidden />}
            {mode === 'signin' ? 'Entrar' : mode === 'signup' ? 'Crear mi cuenta' : 'Enviarme el enlace'}
          </button>

          {mode === 'signin' && (
            <button type="button" className="min-h-11 w-full font-semibold underline" onClick={() => switchMode('forgot')}>
              He olvidado mi contraseña
            </button>
          )}
          {mode === 'forgot' && (
            <button type="button" className="min-h-11 w-full font-semibold underline" onClick={() => switchMode('signin')}>
              Volver a entrar
            </button>
          )}
        </form>
      </main>

      <div className="mt-6 text-center">
        <Link to="/" className="btn btn-ghost w-full">
          Seguir sin cuenta <ArrowRight className="size-5" aria-hidden />
        </Link>
        <p className="mt-1 text-sm text-ink-soft">Tu progreso se guardará solo en este dispositivo.</p>
      </div>
    </div>
  )
}
