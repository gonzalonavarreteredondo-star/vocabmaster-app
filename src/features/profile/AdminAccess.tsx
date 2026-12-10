import { useState, type FormEvent } from 'react'
import { useProgress } from '../../app/progress'
import { failedWordIds } from '../../lib/progress'
import { removeMistake, useMistakeIds } from '../practice/storage'
import { checkAdmin } from './adminAuth'

const inputClass = 'mt-1 min-h-12 w-full rounded-2xl border-2 border-ink bg-paper px-4 text-base'

const AdminPanel = ({ onClose }: { onClose: () => void }) => {
  const { progress, clearMistake } = useProgress()
  const words = failedWordIds(progress)
  const exercises = useMistakeIds()

  const clearFailed = () => {
    if (!confirm('¿Vaciar todas las falladas de este dispositivo?')) return
    Object.keys(progress.mistakes).forEach(clearMistake)
    exercises.forEach(removeMistake)
  }

  return (
    <section className="card p-5" aria-labelledby="admin-t">
      <h2 id="admin-t" className="text-xl font-bold">
        Panel de administración
      </h2>
      <p className="mt-1 text-ink-soft">
        En este dispositivo: {words.length} palabras y {exercises.length} ejercicios fallados.
      </p>
      <button type="button" className="btn mt-3 w-full" onClick={clearFailed} disabled={!words.length && !exercises.length}>
        Vaciar falladas
      </button>
      <button type="button" className="btn btn-ghost mt-2 w-full" onClick={onClose}>
        Cerrar panel
      </button>
    </section>
  )
}

export const AdminAccess = () => {
  const [stage, setStage] = useState<'closed' | 'login' | 'open'>('closed')
  const [user, setUser] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  const close = () => {
    setStage('closed')
    setUser('')
    setPassword('')
    setError('')
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    // crypto.subtle solo existe en https o en localhost.
    const ok = await checkAdmin(user.trim(), password).catch(() => null)
    setPassword('')
    if (ok) return setStage('open')
    setError(ok === null ? 'Este navegador no puede comprobar el acceso aquí.' : 'Usuario o contraseña incorrectos.')
  }

  if (stage === 'open') return <AdminPanel onClose={close} />

  if (stage === 'closed') {
    return (
      <button type="button" className="btn btn-ghost w-full text-sm text-ink-soft" onClick={() => setStage('login')}>
        Acceder al panel de administración
      </button>
    )
  }

  return (
    <form className="card p-5" onSubmit={submit} autoComplete="off">
      <label className="block text-sm font-semibold text-ink-soft">
        Usuario
        <input className={inputClass} value={user} onChange={(e) => setUser(e.target.value)} autoCapitalize="off" spellCheck={false} autoFocus required />
      </label>
      <label className="mt-3 block text-sm font-semibold text-ink-soft">
        Contraseña
        <input className={inputClass} type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" required />
      </label>
      {error && (
        <p role="alert" className="mt-2 font-semibold text-bad">
          {error}
        </p>
      )}
      <div className="mt-4 flex gap-3">
        <button type="submit" className="btn btn-primary flex-1">
          Entrar
        </button>
        <button type="button" className="btn flex-1" onClick={close}>
          Cancelar
        </button>
      </div>
    </form>
  )
}
