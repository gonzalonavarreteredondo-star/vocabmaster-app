import { ArrowLeft, BookOpenCheck, ChevronRight, Clock, Folder, FolderPlus, FolderInput, Pencil, Plus, Trash2 } from 'lucide-react'
import { useMemo, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { useAuth } from '../../app/auth'
import { posLabel } from '../../lib/words'
import { AddWords } from './AddWords'
import { DEFAULT_FOLDER, FOLDER_MAX, folderOf } from './batch'
import { saveClassDeck } from './classDeck'
import type { ClassItem } from './classesApi'
import { ConfirmDialog } from './ConfirmDialog'
import { ErrorNote, LoadingNote } from './Notices'
import { inputCls } from './styles'
import type { useClassItems } from './useClassRoom'

type ItemsApi = ReturnType<typeof useClassItems>

const countLabel = (n: number) => (n === 1 ? '1 palabra' : `${n} palabras`)

type CardProps = {
  item: ClassItem
  canDelete: boolean
  folders: string[] | null
  onDelete: (item: ClassItem) => void
  onMove: (item: ClassItem, folder: string) => void
}

const WordCard = ({ item, canDelete, folders, onDelete, onMove }: CardProps) => {
  const [moving, setMoving] = useState(false)
  const current = folderOf(item)
  return (
    <li className="card p-4">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-baseline gap-2">
            <span className="font-display text-lg font-semibold">{item.term}</span>
            {item.pos && <span className="text-sm text-ink-faint">{posLabel(item.pos)}</span>}
          </p>
          <p className="text-ink-soft">{item.definition}</p>
          {item.example && <p className="mt-1 text-sm italic text-ink-soft">“{item.example}”</p>}
          {item.status === 'pending' && (
            <p className="chip mt-2 border-ink bg-mark-orange text-[#1f2a44]">
              <Clock className="size-4" aria-hidden="true" /> Pendiente de revisión
            </p>
          )}
        </div>
        {folders && folders.length > 1 && (
          <button
            type="button"
            className="btn btn-ghost size-12 shrink-0 !min-h-12 !px-0"
            aria-label={`Mover ${item.term} a otra carpeta`}
            aria-expanded={moving}
            onClick={() => setMoving((m) => !m)}
          >
            <FolderInput className="size-5" aria-hidden="true" />
          </button>
        )}
        {canDelete && (
          <button
            type="button"
            className="btn btn-ghost size-12 shrink-0 !min-h-12 !px-0"
            aria-label={`Borrar la palabra ${item.term}`}
            onClick={() => onDelete(item)}
          >
            <Trash2 className="size-5" aria-hidden="true" />
          </button>
        )}
      </div>
      {moving && folders && (
        <div className="mt-3">
          <label htmlFor={`move-${item.id}`} className="mb-1 block text-sm font-semibold text-ink-soft">
            Mover a la carpeta
          </label>
          <select
            id={`move-${item.id}`}
            className={inputCls}
            value={current}
            onChange={(e) => {
              setMoving(false)
              if (e.target.value !== current) onMove(item, e.target.value)
            }}
          >
            {folders.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>
        </div>
      )}
    </li>
  )
}

type NameFormProps = {
  label: string
  initial: string
  submitLabel: string
  taken: string[]
  onSubmit: (name: string) => void | Promise<void>
  onCancel: () => void
}

/** Nombre de carpeta: crear una nueva o renombrar. */
const FolderNameForm = ({ label, initial, submitLabel, taken, onSubmit, onCancel }: NameFormProps) => {
  const [name, setName] = useState(initial)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const clean = name.trim().replace(/\s+/g, ' ')
    if (!clean) return setError('Escribe un nombre.')
    if (clean !== initial && taken.some((t) => t.toLowerCase() === clean.toLowerCase())) {
      return setError('Ya hay una carpeta con ese nombre.')
    }
    if (clean === initial) return onCancel()
    setBusy(true)
    try {
      await onSubmit(clean)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Algo ha fallado.')
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="card space-y-3 p-4" noValidate>
      <label htmlFor="folder-name" className="block font-semibold">
        {label}
      </label>
      <input
        id="folder-name"
        className={inputCls}
        value={name}
        onChange={(e) => setName(e.target.value)}
        maxLength={FOLDER_MAX}
        placeholder="Ej.: Unidad 3 · La comida"
        autoFocus
      />
      {error && <ErrorNote message={error} />}
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <button type="button" className="btn btn-ghost" onClick={onCancel} disabled={busy}>
          Cancelar
        </button>
        <button type="submit" className="btn btn-mark" disabled={busy}>
          {busy ? 'Guardando…' : submitLabel}
        </button>
      </div>
    </form>
  )
}

type Props = { items: ItemsApi; userId: string; canManage: boolean }

export const WordsTab = ({ items, userId, canManage }: Props) => {
  const navigate = useNavigate()
  const { profile } = useAuth()
  const [open, setOpen] = useState<string | null>(null)
  const [newFolders, setNewFolders] = useState<string[]>([])
  const [adding, setAdding] = useState(false)
  const [naming, setNaming] = useState<'new' | 'rename' | null>(null)
  const [toDelete, setToDelete] = useState<ClassItem | null>(null)
  const [folderToDelete, setFolderToDelete] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const visible = useMemo(
    () => items.items.filter((i) => i.status === 'approved' || i.created_by === userId),
    [items.items, userId],
  )
  const approved = useMemo(() => items.items.filter((i) => i.status === 'approved'), [items.items])
  const byFolder = useMemo(() => {
    const map = new Map<string, ClassItem[]>()
    for (const name of newFolders) map.set(name, [])
    for (const i of visible) {
      const key = folderOf(i)
      map.set(key, [...(map.get(key) ?? []), i])
    }
    return map
  }, [visible, newFolders])
  const folders = useMemo(() => [...byFolder.keys()].sort((a, b) => a.localeCompare(b, 'es')), [byFolder])
  const existingTerms = useMemo(() => items.items.map((i) => i.term), [items.items])

  const run = async (action: () => Promise<void>) => {
    setBusy(true)
    setError(null)
    try {
      await action()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Algo ha fallado.')
    } finally {
      setBusy(false)
    }
  }

  const study = (list: ClassItem[]) => {
    const saved = saveClassDeck(list, profile?.cefr_level ?? 'B1')
    if (saved > 0) navigate('/aprender?source=class')
  }

  const openFolder = (name: string | null) => {
    setOpen(name)
    setAdding(false)
    setNaming(null)
    setError(null)
  }

  const createFolder = (name: string) => {
    setNewFolders((prev) => [...prev, name])
    setNaming(null)
    setOpen(name)
    setAdding(true)
  }

  const renameOpen = async (to: string) => {
    if (!open) return
    const from = open
    if ((byFolder.get(from) ?? []).length > 0 || from === DEFAULT_FOLDER) await items.rename(from, to)
    setNewFolders((prev) => prev.map((f) => (f === from ? to : f)))
    setNaming(null)
    setOpen(to)
  }

  const discardEmpty = (name: string) => {
    setNewFolders((prev) => prev.filter((f) => f !== name))
    openFolder(null)
  }

  const confirmDelete = () =>
    run(async () => {
      if (toDelete) await items.remove(toDelete.id)
      setToDelete(null)
    }).finally(() => setToDelete(null))

  const confirmFolderDelete = () =>
    run(async () => {
      if (!folderToDelete) return
      await items.removeFolder(folderToDelete)
      setNewFolders((prev) => prev.filter((f) => f !== folderToDelete))
      openFolder(null)
    }).finally(() => setFolderToDelete(null))

  if (items.loading) return <LoadingNote />
  if (items.error) return <ErrorNote message={items.error} />

  const saveMany = items.addMany

  /* ---------- Dentro de una carpeta ---------- */
  if (open !== null) {
    const list = byFolder.get(open) ?? []
    const ready = list.filter((i) => i.status === 'approved')
    return (
      <section aria-labelledby="folder-title" className="space-y-4">
        <button type="button" className="btn btn-ghost !min-h-10 px-3 text-sm" onClick={() => openFolder(null)}>
          <ArrowLeft className="size-4" aria-hidden="true" /> Todas las carpetas
        </button>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="folder-title" className="text-xl">
            <span className="mark">{open}</span> <span className="text-base text-ink-faint">({countLabel(list.length)})</span>
          </h2>
          {canManage && naming === null && (
            <div className="flex gap-1">
              <button type="button" className="btn btn-ghost !min-h-10 px-3 text-sm" onClick={() => setNaming('rename')}>
                <Pencil className="size-4" aria-hidden="true" /> Renombrar
              </button>
              <button
                type="button"
                className="btn btn-ghost !min-h-10 px-3 text-sm"
                onClick={() => (list.length === 0 ? discardEmpty(open) : setFolderToDelete(open))}
              >
                <Trash2 className="size-4" aria-hidden="true" /> Borrar
              </button>
            </div>
          )}
        </div>

        {naming === 'rename' && (
          <FolderNameForm
            label="Nuevo nombre de la carpeta"
            initial={open}
            submitLabel="Renombrar"
            taken={folders}
            onSubmit={renameOpen}
            onCancel={() => setNaming(null)}
          />
        )}

        <div className="flex flex-col gap-3 sm:flex-row">
          <button type="button" className="btn btn-primary flex-1" onClick={() => study(ready)} disabled={ready.length === 0}>
            <BookOpenCheck className="size-5" aria-hidden="true" /> Estudiar esta carpeta
          </button>
          {!adding && (
            <button type="button" className="btn flex-1" onClick={() => setAdding(true)}>
              <Plus className="size-5" aria-hidden="true" /> Añadir palabras
            </button>
          )}
        </div>

        {adding && (
          <AddWords folder={open} folders={folders} existing={existingTerms} saveMany={saveMany} onClose={() => setAdding(false)} />
        )}
        {error && <ErrorNote message={error} />}

        {list.length === 0 ? (
          <div className="card p-6 text-center">
            <p className="hand text-2xl text-ink-soft">Carpeta vacía</p>
            <p className="mt-1 text-sm text-ink-soft">Añade palabras para que la clase pueda estudiarlas.</p>
          </div>
        ) : (
          <ul className="space-y-3">
            {list.map((item) => (
              <WordCard
                key={item.id}
                item={item}
                canDelete={item.created_by === userId || canManage}
                folders={canManage ? folders : null}
                onDelete={setToDelete}
                onMove={(it, to) => void run(() => items.move(it.id, to))}
              />
            ))}
          </ul>
        )}

        {toDelete && (
          <ConfirmDialog
            title="¿Borrar esta palabra?"
            body={`“${toDelete.term}” desaparecerá de la clase para todos.`}
            confirmLabel="Borrar palabra"
            busy={busy}
            onConfirm={confirmDelete}
            onCancel={() => setToDelete(null)}
          />
        )}
        {folderToDelete && (
          <ConfirmDialog
            title="¿Borrar la carpeta?"
            body={`Se borrarán «${folderToDelete}» y sus ${countLabel(list.length)} para toda la clase. No se puede deshacer.`}
            confirmLabel="Borrar carpeta"
            busy={busy}
            onConfirm={confirmFolderDelete}
            onCancel={() => setFolderToDelete(null)}
          />
        )}
      </section>
    )
  }

  /* ---------- Lista de carpetas ---------- */
  return (
    <section aria-labelledby="words-title" className="space-y-4">
      <h2 id="words-title" className="text-xl">
        Palabras de la clase <span className="text-ink-faint">({approved.length})</span>
      </h2>

      <div className="flex flex-col gap-3 sm:flex-row">
        <button type="button" className="btn btn-primary flex-1" onClick={() => study(approved)} disabled={approved.length === 0}>
          <BookOpenCheck className="size-5" aria-hidden="true" /> Estudiar todas
        </button>
        {!adding && (
          <button type="button" className="btn flex-1" onClick={() => setAdding(true)}>
            <Plus className="size-5" aria-hidden="true" /> Añadir palabras
          </button>
        )}
      </div>

      {adding && (
        <AddWords folder={null} folders={folders} existing={existingTerms} saveMany={saveMany} onClose={() => setAdding(false)} />
      )}
      {error && <ErrorNote message={error} />}

      {folders.length === 0 ? (
        <div className="card p-6 text-center">
          <p className="hand text-2xl text-ink-soft">Aquí todavía no hay palabras</p>
          <p className="mt-1 text-sm text-ink-soft">Añade las primeras para que la clase pueda estudiarlas.</p>
        </div>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2" aria-label="Carpetas">
          {folders.map((name) => {
            const list = byFolder.get(name) ?? []
            const pending = list.filter((i) => i.status === 'pending').length
            return (
              <li key={name}>
                <button
                  type="button"
                  className="card flex min-h-16 w-full items-center gap-3 p-4 text-left"
                  onClick={() => openFolder(name)}
                >
                  <Folder className="size-6 shrink-0 text-ink-soft" aria-hidden="true" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{name}</span>
                    <span className="text-sm text-ink-soft">
                      {countLabel(list.length)}
                      {pending > 0 && ` · ${pending} pendiente${pending === 1 ? '' : 's'}`}
                    </span>
                  </span>
                  <ChevronRight className="size-5 shrink-0 text-ink-faint" aria-hidden="true" />
                </button>
              </li>
            )
          })}
        </ul>
      )}

      {canManage &&
        (naming === 'new' ? (
          <FolderNameForm
            label="Nombre de la carpeta nueva"
            initial=""
            submitLabel="Crear carpeta"
            taken={folders}
            onSubmit={createFolder}
            onCancel={() => setNaming(null)}
          />
        ) : (
          <button type="button" className="btn btn-ghost w-full" onClick={() => setNaming('new')}>
            <FolderPlus className="size-5" aria-hidden="true" /> Nueva carpeta
          </button>
        ))}
    </section>
  )
}
