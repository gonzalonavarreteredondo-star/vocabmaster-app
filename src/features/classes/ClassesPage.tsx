import { ChevronRight, KeyRound, Plus, UsersRound } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { useAuth } from '../../app/auth'
import { CODE_LENGTH, DESCRIPTION_MAX, NAME_MAX, normalizeCode } from './classesApi'
import { ErrorNote, LoadingNote, NeedsAccount } from './Notices'
import { inputCls, labelCls } from './styles'
import { useClasses } from './useClasses'

type Actions = Pick<ReturnType<typeof useClasses>, 'join' | 'create'>

const JoinForm = ({ join }: Pick<Actions, 'join'>) => {
  const navigate = useNavigate()
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (code.length !== CODE_LENGTH) return setError(`El código tiene ${CODE_LENGTH} caracteres.`)
    setBusy(true)
    setError(null)
    try {
      const found = await join(code)
      navigate(`/clases/${found.id}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Algo ha fallado.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="card p-5" noValidate>
      <h2 className="flex items-center gap-2 text-xl">
        <KeyRound className="size-5" aria-hidden="true" /> Unirme con un código
      </h2>
      <p className="mt-1 text-sm text-ink-soft">Te lo da quien creó la clase: son {CODE_LENGTH} letras o números.</p>
      <label htmlFor="join-code" className={`${labelCls} mt-4`}>
        Código de la clase
      </label>
      <div className="flex gap-3">
        <input
          id="join-code"
          className={`${inputCls} font-mono uppercase tracking-[0.3em]`}
          value={code}
          onChange={(e) => setCode(normalizeCode(e.target.value))}
          maxLength={CODE_LENGTH}
          autoCapitalize="characters"
          autoCorrect="off"
          autoComplete="off"
          spellCheck={false}
          inputMode="text"
          placeholder="ABC2345"
          aria-describedby={error ? 'join-error' : undefined}
        />
        <button type="submit" className="btn btn-primary shrink-0" disabled={busy || code.length === 0}>
          {busy ? 'Entrando…' : 'Unirme'}
        </button>
      </div>
      {error && (
        <div id="join-error" className="mt-3">
          <ErrorNote message={error} />
        </div>
      )}
    </form>
  )
}

const CreateForm = ({ create }: Pick<Actions, 'create'>) => {
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return setError('Ponle un nombre a la clase.')
    setBusy(true)
    setError(null)
    try {
      const created = await create(name, description)
      navigate(`/clases/${created.id}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Algo ha fallado.')
    } finally {
      setBusy(false)
    }
  }

  if (!open) {
    return (
      <button type="button" className="btn w-full" onClick={() => setOpen(true)}>
        <Plus className="size-5" aria-hidden="true" /> Crear una clase
      </button>
    )
  }

  return (
    <form onSubmit={submit} className="card p-5" noValidate>
      <h2 className="flex items-center gap-2 text-xl">
        <Plus className="size-5" aria-hidden="true" /> Crear una clase
      </h2>
      <label htmlFor="class-name" className={`${labelCls} mt-4`}>
        Nombre
      </label>
      <input
        id="class-name"
        className={inputCls}
        value={name}
        onChange={(e) => setName(e.target.value)}
        maxLength={NAME_MAX}
        placeholder="Inglés B1 – Lunes y miércoles"
        autoComplete="off"
      />
      <label htmlFor="class-desc" className={`${labelCls} mt-4`}>
        Descripción (opcional)
      </label>
      <textarea
        id="class-desc"
        className={`${inputCls} min-h-24 py-3`}
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        maxLength={DESCRIPTION_MAX}
        placeholder="Para qué es la clase, qué vais a trabajar…"
      />
      {error && (
        <div className="mt-3">
          <ErrorNote message={error} />
        </div>
      )}
      <div className="mt-4 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <button type="button" className="btn btn-ghost" onClick={() => setOpen(false)} disabled={busy}>
          Cancelar
        </button>
        <button type="submit" className="btn btn-mark" disabled={busy}>
          {busy ? 'Creando…' : 'Crear clase'}
        </button>
      </div>
    </form>
  )
}

export const ClassesPage = () => {
  const { session, loading: authLoading } = useAuth()
  const userId = session?.user.id ?? null
  const { classes, loading, error, create, join } = useClasses(userId)

  if (authLoading) return <LoadingNote />
  if (!userId) return <NeedsAccount />

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <header>
        <h1 className="text-3xl">Clases</h1>
        <p className="mt-1 text-ink-soft">Estudia con tu grupo: palabras compartidas, chat y ranking.</p>
      </header>

      <div className="grid gap-4 md:grid-cols-2">
        <JoinForm join={join} />
        <div className="md:self-start">
          <CreateForm create={create} />
        </div>
      </div>

      <section aria-labelledby="my-classes">
        <h2 id="my-classes" className="mb-3 text-xl">
          Mis clases
        </h2>
        {loading ? (
          <LoadingNote />
        ) : error ? (
          <ErrorNote message={error} />
        ) : classes.length === 0 ? (
          <div className="card p-6 text-center">
            <p className="hand text-2xl text-ink-soft">Aún no estás en ninguna clase</p>
            <p className="mt-1 text-sm text-ink-soft">Únete con un código o crea la tuya arriba.</p>
          </div>
        ) : (
          <ul className="space-y-3">
            {classes.map((c) => (
              <li key={c.id}>
                <Link
                  to={`/clases/${c.id}`}
                  className="card flex min-h-16 items-center gap-3 p-4 transition-colors hover:bg-paper-2"
                >
                  <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-mark-blue text-[#1f2a44]">
                    <UsersRound className="size-5" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-display text-lg font-semibold">{c.name}</span>
                    <span className="mt-0.5 flex flex-wrap items-center gap-2 text-sm text-ink-soft">
                      <span className="chip">{c.owner_id === userId ? 'Eres el dueño' : 'Alumno'}</span>
                      <span>
                        {c.memberCount} {c.memberCount === 1 ? 'persona' : 'personas'}
                      </span>
                    </span>
                  </span>
                  <ChevronRight className="size-5 shrink-0 text-ink-faint" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
