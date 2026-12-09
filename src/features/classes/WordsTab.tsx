import { BookOpenCheck, Clock, Plus, Trash2 } from 'lucide-react'
import { useMemo, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { useAuth } from '../../app/auth'
import { saveClassDeck } from './classDeck'
import type { ClassItem, NewItem } from './classesApi'
import { ConfirmDialog } from './ConfirmDialog'
import { ErrorNote, LoadingNote } from './Notices'
import { inputCls, labelCls } from './styles'
import type { useClassItems } from './useClassRoom'

type ItemsApi = ReturnType<typeof useClassItems>

const POS_OPTIONS = [
  { value: '', label: 'Sin indicar' },
  { value: 'noun', label: 'Sustantivo (noun)' },
  { value: 'verb', label: 'Verbo (verb)' },
  { value: 'adjective', label: 'Adjetivo (adjective)' },
  { value: 'adverb', label: 'Adverbio (adverb)' },
  { value: 'phrase', label: 'Expresión (phrase)' },
]

const EMPTY: NewItem = { term: '', definition: '', pos: '', example: '', topic: '' }

const AddWordForm = ({ add, onClose }: { add: ItemsApi['add']; onClose: () => void }) => {
  const [draft, setDraft] = useState<NewItem>(EMPTY)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const set = (patch: Partial<NewItem>) => setDraft((d) => ({ ...d, ...patch }))

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!draft.term.trim() || !draft.definition.trim()) {
      return setError('Escribe la palabra y su significado.')
    }
    setBusy(true)
    setError(null)
    setNotice(null)
    try {
      const created = await add({ ...draft, topic: draft.topic.trim() || 'General' })
      setNotice(
        created.status === 'pending'
          ? 'Guardada. Un moderador la revisará antes de que la vea el resto de la clase.'
          : 'Palabra añadida a la clase.',
      )
      setDraft(EMPTY)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Algo ha fallado.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="card space-y-4 p-5" noValidate>
      <h3 className="text-lg">Añadir una palabra</h3>
      <div>
        <label htmlFor="w-term" className={labelCls}>
          Palabra o expresión (en inglés)
        </label>
        <input
          id="w-term"
          className={inputCls}
          value={draft.term}
          onChange={(e) => set({ term: e.target.value })}
          maxLength={80}
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
        />
      </div>
      <div>
        <label htmlFor="w-def" className={labelCls}>
          Significado en español
        </label>
        <input
          id="w-def"
          className={inputCls}
          value={draft.definition}
          onChange={(e) => set({ definition: e.target.value })}
          maxLength={200}
          placeholder="Si hay varios, sepáralos con ; o /"
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="w-pos" className={labelCls}>
            Tipo de palabra
          </label>
          <select id="w-pos" className={inputCls} value={draft.pos} onChange={(e) => set({ pos: e.target.value })}>
            {POS_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="w-topic" className={labelCls}>
            Tema
          </label>
          <input
            id="w-topic"
            className={inputCls}
            value={draft.topic}
            onChange={(e) => set({ topic: e.target.value })}
            maxLength={40}
            placeholder="General"
          />
        </div>
      </div>
      <div>
        <label htmlFor="w-ex" className={labelCls}>
          Ejemplo (opcional)
        </label>
        <input
          id="w-ex"
          className={inputCls}
          value={draft.example}
          onChange={(e) => set({ example: e.target.value })}
          maxLength={200}
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
        />
      </div>
      <div aria-live="polite" className="space-y-2">
        {error && <ErrorNote message={error} />}
        {notice && <p className="text-sm font-semibold text-ok">{notice}</p>}
      </div>
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <button type="button" className="btn btn-ghost" onClick={onClose} disabled={busy}>
          Cerrar
        </button>
        <button type="submit" className="btn btn-mark" disabled={busy}>
          {busy ? 'Guardando…' : 'Añadir palabra'}
        </button>
      </div>
    </form>
  )
}

type CardProps = { item: ClassItem; canDelete: boolean; onDelete: (item: ClassItem) => void }

const WordCard = ({ item, canDelete, onDelete }: CardProps) => (
  <li className="card flex items-start gap-3 p-4">
    <div className="min-w-0 flex-1">
      <p className="flex flex-wrap items-baseline gap-2">
        <span className="font-display text-lg font-semibold">{item.term}</span>
        {item.pos && <span className="text-sm text-ink-faint">{item.pos}</span>}
      </p>
      <p className="text-ink-soft">{item.definition}</p>
      {item.example && <p className="mt-1 text-sm italic text-ink-soft">“{item.example}”</p>}
      {item.status === 'pending' && (
        <p className="chip mt-2 border-ink bg-mark-orange text-[#1f2a44]">
          <Clock className="size-4" aria-hidden="true" /> Pendiente de revisión
        </p>
      )}
    </div>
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
  </li>
)

type Props = { items: ItemsApi; userId: string; canModerate: boolean }

export const WordsTab = ({ items, userId, canModerate }: Props) => {
  const navigate = useNavigate()
  const { profile } = useAuth()
  const [adding, setAdding] = useState(false)
  const [toDelete, setToDelete] = useState<ClassItem | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const visible = useMemo(
    () => items.items.filter((i) => i.status === 'approved' || i.created_by === userId),
    [items.items, userId],
  )
  const approved = useMemo(() => items.items.filter((i) => i.status === 'approved'), [items.items])
  const groups = useMemo(() => {
    const map = new Map<string, ClassItem[]>()
    for (const i of visible) {
      const key = i.topic.trim() || 'General'
      map.set(key, [...(map.get(key) ?? []), i])
    }
    return [...map.entries()].sort(([a], [b]) => a.localeCompare(b, 'es'))
  }, [visible])

  const study = () => {
    const saved = saveClassDeck(approved, profile?.cefr_level ?? 'B1')
    if (saved > 0) navigate('/aprender?source=class')
  }

  const confirmDelete = async () => {
    if (!toDelete) return
    setBusy(true)
    setError(null)
    try {
      await items.remove(toDelete.id)
      setToDelete(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Algo ha fallado.')
      setToDelete(null)
    } finally {
      setBusy(false)
    }
  }

  if (items.loading) return <LoadingNote />
  if (items.error) return <ErrorNote message={items.error} />

  return (
    <section aria-labelledby="words-title" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="words-title" className="text-xl">
          Palabras de la clase <span className="text-ink-faint">({approved.length})</span>
        </h2>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <button type="button" className="btn btn-primary flex-1" onClick={study} disabled={approved.length === 0}>
          <BookOpenCheck className="size-5" aria-hidden="true" /> Estudiar estas palabras
        </button>
        {!adding && (
          <button type="button" className="btn flex-1" onClick={() => setAdding(true)}>
            <Plus className="size-5" aria-hidden="true" /> Añadir palabra
          </button>
        )}
      </div>

      {adding && <AddWordForm add={items.add} onClose={() => setAdding(false)} />}
      {error && <ErrorNote message={error} />}

      {groups.length === 0 ? (
        <div className="card p-6 text-center">
          <p className="hand text-2xl text-ink-soft">Aquí todavía no hay palabras</p>
          <p className="mt-1 text-sm text-ink-soft">Añade la primera para que la clase pueda estudiarla.</p>
        </div>
      ) : (
        groups.map(([topic, list]) => (
          <div key={topic}>
            <h3 className="mb-2 text-base text-ink-soft">
              <span className="mark">{topic}</span>
            </h3>
            <ul className="space-y-3">
              {list.map((item) => (
                <WordCard
                  key={item.id}
                  item={item}
                  canDelete={item.created_by === userId || canModerate}
                  onDelete={setToDelete}
                />
              ))}
            </ul>
          </div>
        ))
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
    </section>
  )
}
