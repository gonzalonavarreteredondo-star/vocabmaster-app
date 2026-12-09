import { Check, KeyRound, Loader2, LogOut, UserPlus } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { useAuth } from '../../app/auth'
import { supabase } from '../../lib/supabase'
import { authMessage, MIN_PASSWORD } from '../auth/authErrors'

const inputClass = 'min-h-12 w-full rounded-2xl border-2 border-ink bg-paper px-4 text-base'

const NameForm = ({ initial, userId, onSaved }: { initial: string; userId: string; onSaved: () => Promise<void> }) => {
  const [name, setName] = useState(initial)
  const [state, setState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle')

  const save = async (e: FormEvent) => {
    e.preventDefault()
    setState('saving')
    const { error } = await supabase.from('profiles').update({ display_name: name.trim() || null }).eq('id', userId)
    if (error) return setState('error')
    await onSaved()
    setState('saved')
  }

  return (
    <form onSubmit={save} className="mt-3">
      <label htmlFor="p-name" className="mb-1 block font-semibold">Tu nombre</label>
      <div className="flex gap-2">
        <input id="p-name" className={inputClass} value={name} maxLength={40} autoComplete="given-name"
          onChange={(e) => { setName(e.target.value); setState('idle') }} />
        <button type="submit" className="btn shrink-0" disabled={state === 'saving' || name.trim() === initial}>
          {state === 'saving' ? <Loader2 className="size-5 animate-spin" aria-hidden /> : 'Guardar'}
        </button>
      </div>
      <p aria-live="polite" className={`mt-1 min-h-6 text-sm ${state === 'error' ? 'text-bad' : 'text-ok'}`}>
        {state === 'saved' && (<><Check className="mr-1 inline size-4" aria-hidden />Nombre guardado.</>)}
        {state === 'error' && 'No hemos podido guardar el nombre. Inténtalo de nuevo.'}
      </p>
    </form>
  )
}

const PasswordForm = () => {
  const [pw, setPw] = useState('')
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [busy, setBusy] = useState(false)

  const save = async (e: FormEvent) => {
    e.preventDefault()
    if (pw.length < MIN_PASSWORD) return setMsg({ ok: false, text: `Mínimo ${MIN_PASSWORD} caracteres.` })
    setBusy(true)
    const { error } = await supabase.auth.updateUser({ password: pw })
    setBusy(false)
    if (error) return setMsg({ ok: false, text: authMessage(error) })
    setPw('')
    setMsg({ ok: true, text: 'Contraseña cambiada.' })
  }

  return (
    <details className="mt-4 rounded-2xl border border-rule p-3">
      <summary className="flex min-h-11 cursor-pointer items-center gap-2 font-semibold">
        <KeyRound className="size-5" aria-hidden /> Cambiar contraseña
      </summary>
      <form onSubmit={save} className="mt-2">
        <label htmlFor="p-pw" className="mb-1 block text-sm font-semibold">Nueva contraseña</label>
        <div className="flex gap-2">
          <input id="p-pw" type="password" className={inputClass} value={pw} autoComplete="new-password"
            onChange={(e) => { setPw(e.target.value); setMsg(null) }} />
          <button type="submit" className="btn shrink-0" disabled={busy}>Cambiar</button>
        </div>
        <p aria-live="polite" className={`mt-1 min-h-6 text-sm ${msg?.ok ? 'text-ok' : 'text-bad'}`}>{msg?.text}</p>
      </form>
    </details>
  )
}

export const AccountCard = () => {
  const { session, profile, userId, refreshProfile, signOut } = useAuth()
  const navigate = useNavigate()

  if (!session) {
    return (
      <section className="card p-5" aria-labelledby="acc-t">
        <h2 id="acc-t" className="text-xl font-bold">Estás sin cuenta</h2>
        <p className="mt-1 text-ink-soft">Tu progreso se guarda solo en este dispositivo. Con una cuenta lo tendrás en todos.</p>
        <Link to="/entrar" className="btn btn-mark mt-4 w-full">
          <UserPlus className="size-5" aria-hidden /> Crear cuenta o entrar
        </Link>
      </section>
    )
  }

  return (
    <section className="card p-5" aria-labelledby="acc-t">
      <h2 id="acc-t" className="text-xl font-bold">Tu cuenta</h2>
      <p className="mt-1 break-all text-ink-soft">{session.user.email}</p>
      <NameForm key={userId} initial={profile?.display_name ?? ''} userId={userId} onSaved={refreshProfile} />
      <PasswordForm />
      <button
        type="button"
        className="btn mt-4 w-full"
        onClick={async () => {
          await signOut()
          navigate('/entrar')
        }}
      >
        <LogOut className="size-5" aria-hidden /> Cerrar sesión
      </button>
    </section>
  )
}
