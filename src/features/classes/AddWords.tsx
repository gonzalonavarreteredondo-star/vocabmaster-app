import { Check, Search } from 'lucide-react'
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { LEVELS } from '../../config'
import { loadAll, loadIndex, posLabel, type WordIndex } from '../../lib/words'
import type { Level, Word } from '../../types'
import {
  BATCH_MAX,
  DEFAULT_FOLDER,
  buildBankLookup,
  parseBatch,
  termKey,
  wordToItem,
  type BankLookup,
  type LineStatus,
} from './batch'
import type { ClassItem, NewItem } from './classesApi'
import { ErrorNote } from './Notices'
import { inputCls, labelCls } from './styles'

type Mode = 'list' | 'bank' | 'one'

const MODES: { id: Mode; label: string }[] = [
  { id: 'list', label: 'Pegar lista' },
  { id: 'bank', label: 'Del banco' },
  { id: 'one', label: 'Una a una' },
]

const POS_OPTIONS = [
  { value: '', label: 'Sin indicar' },
  { value: 'noun', label: 'Sustantivo (noun)' },
  { value: 'verb', label: 'Verbo (verb)' },
  { value: 'adjective', label: 'Adjetivo (adjective)' },
  { value: 'adverb', label: 'Adverbio (adverb)' },
  { value: 'phrase', label: 'Expresión (phrase)' },
]

const BANK_RESULTS = 40

const savedMessage = (created: ClassItem[]): string => {
  const pending = created.filter((c) => c.status === 'pending').length
  const total = created.length === 1 ? '1 palabra añadida' : `${created.length} palabras añadidas`
  if (pending === 0) return `${total}.`
  return `${total}. ${pending === 1 ? 'Una queda' : `${pending} quedan`} pendiente${pending === 1 ? '' : 's'} de revisión.`
}

const messageOf = (err: unknown) => (err instanceof Error ? err.message : 'Algo ha fallado.')

/** El banco de Spiki (9.700 palabras), cargado solo cuando hace falta. */
const useBank = (enabled: boolean) => {
  const [words, setWords] = useState<Word[] | null>(null)
  const [index, setIndex] = useState<WordIndex | null>(null)
  const [error, setError] = useState(false)
  useEffect(() => {
    if (!enabled || words) return
    let cancelled = false
    Promise.all([loadAll(), loadIndex()])
      .then(([w, i]) => {
        if (cancelled) return
        setWords(w)
        setIndex(i)
      })
      .catch(() => !cancelled && setError(true))
    return () => {
      cancelled = true
    }
  }, [enabled, words])
  const lookup = useMemo<BankLookup>(() => buildBankLookup(words ?? []), [words])
  return { words, index, lookup, error }
}

const STATUS_TEXT: Record<LineStatus, string> = {
  ok: 'Lista',
  bank: 'Traducción de Spiki',
  duplicate: 'Ya está en la clase',
  missing: 'Falta la traducción',
}

type SaveMany = (items: NewItem[]) => Promise<ClassItem[]>

const PasteList = ({ folder, existing, saveMany }: { folder: string; existing: string[]; saveMany: SaveMany }) => {
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const bank = useBank(true)

  const rows = useMemo(() => parseBatch(text, folder, existing, bank.lookup), [text, folder, existing, bank.lookup])
  const ready = rows.filter((r) => r.item)
  const tooMany = ready.length > BATCH_MAX

  const submit = async () => {
    if (ready.length === 0 || tooMany) return
    setBusy(true)
    setError(null)
    setNotice(null)
    try {
      const created = await saveMany(ready.flatMap((r) => (r.item ? [r.item] : [])))
      setNotice(savedMessage(created))
      // Se quedan en el cuadro solo las que no se han guardado, para corregirlas.
      setText(rows.filter((r) => r.status === 'missing').map((r) => r.term).join('\n'))
    } catch (err) {
      setError(messageOf(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <label htmlFor="w-list" className={labelCls}>
          Una palabra por línea
        </label>
        <textarea
          id="w-list"
          className={`${inputCls} min-h-40 py-3 font-mono text-base`}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={'apple - manzana\nto borrow - pedir prestado\nkitchen'}
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          aria-describedby="w-list-help"
        />
        <p id="w-list-help" className="mt-1 text-sm text-ink-soft">
          Si no pones la traducción, Spiki la busca en su banco. También puedes pegar dos columnas de una hoja de cálculo.
        </p>
      </div>

      {rows.length > 0 && (
        <div className="space-y-2">
          <p className="text-sm font-semibold">
            {ready.length} para añadir
            {rows.length > ready.length && (
              <span className="text-ink-soft"> · {rows.length - ready.length} se salta{rows.length - ready.length === 1 ? '' : 'n'}</span>
            )}
            {!bank.words && !bank.error && <span className="text-ink-faint"> · buscando en el banco…</span>}
          </p>
          <ul className="max-h-72 space-y-1 overflow-y-auto rounded-2xl border-2 border-rule p-2" aria-label="Vista previa">
            {rows.map((r) => (
              <li
                key={r.line}
                className={`flex flex-wrap items-baseline gap-x-2 rounded-xl px-2 py-1 ${r.item ? '' : 'bg-paper-3 text-ink-soft'}`}
              >
                <span className="font-semibold">{r.term}</span>
                {r.definition && <span className="text-ink-soft">→ {r.definition}</span>}
                <span
                  className={`ml-auto text-xs font-semibold ${r.status === 'missing' ? 'text-bad' : r.status === 'duplicate' ? 'text-ink-faint' : 'text-ok'}`}
                >
                  {STATUS_TEXT[r.status]}
                </span>
              </li>
            ))}
          </ul>
          {bank.error && <p className="text-sm text-ink-soft">No hemos podido abrir el banco: escribe tú las traducciones.</p>}
          {tooMany && <ErrorNote message={`Como mucho ${BATCH_MAX} palabras de cada vez. Divide la lista en partes.`} />}
        </div>
      )}

      <div aria-live="polite" className="space-y-2">
        {error && <ErrorNote message={error} />}
        {notice && <p className="text-sm font-semibold text-ok">{notice}</p>}
      </div>
      <button type="button" className="btn btn-mark w-full" onClick={submit} disabled={busy || ready.length === 0 || tooMany}>
        {busy ? 'Guardando…' : ready.length === 1 ? 'Añadir 1 palabra' : `Añadir ${ready.length} palabras`}
      </button>
    </div>
  )
}

const BankPicker = ({ folder, existing, saveMany }: { folder: string; existing: string[]; saveMany: SaveMany }) => {
  const bank = useBank(true)
  const [query, setQuery] = useState('')
  const [level, setLevel] = useState<Level | ''>('')
  const [topic, setTopic] = useState('')
  const [picked, setPicked] = useState<Map<string, Word>>(new Map())
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const taken = useMemo(() => new Set(existing.map(termKey)), [existing])

  const results = useMemo(() => {
    if (!bank.words) return []
    const q = termKey(query)
    if (!q && !level && !topic) return []
    const out: Word[] = []
    for (const w of bank.words) {
      if (level && w.level !== level) continue
      if (topic && !w.topics.includes(topic)) continue
      if (q && !termKey(w.en).startsWith(q) && !w.es.some((e) => termKey(e).startsWith(q))) continue
      out.push(w)
      if (out.length >= BANK_RESULTS) break
    }
    return out
  }, [bank.words, query, level, topic])

  const toggle = (w: Word) =>
    setPicked((prev) => {
      const next = new Map(prev)
      if (next.has(w.id)) next.delete(w.id)
      else if (next.size < BATCH_MAX) next.set(w.id, w)
      return next
    })

  const free = results.filter((w) => !taken.has(termKey(w.en)))
  const allPicked = free.length > 0 && free.every((w) => picked.has(w.id))
  const toggleAll = () =>
    setPicked((prev) => {
      const next = new Map(prev)
      for (const w of free) {
        if (allPicked) next.delete(w.id)
        else if (next.size < BATCH_MAX) next.set(w.id, w)
      }
      return next
    })

  const submit = async () => {
    if (picked.size === 0) return
    setBusy(true)
    setError(null)
    setNotice(null)
    try {
      const created = await saveMany([...picked.values()].map((w) => wordToItem(w, folder)))
      setNotice(savedMessage(created))
      setPicked(new Map())
    } catch (err) {
      setError(messageOf(err))
    } finally {
      setBusy(false)
    }
  }

  if (bank.error) return <ErrorNote message="No hemos podido abrir el banco de palabras. Revisa tu conexión." />

  return (
    <div className="space-y-4">
      <div className="relative">
        <label htmlFor="w-search" className="sr-only">
          Buscar en el banco
        </label>
        <Search className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-ink-faint" aria-hidden="true" />
        <input
          id="w-search"
          type="search"
          className={`${inputCls} pl-12`}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Busca en inglés o en español"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="w-level" className={labelCls}>
            Nivel
          </label>
          <select id="w-level" className={inputCls} value={level} onChange={(e) => setLevel(e.target.value as Level | '')}>
            <option value="">Todos</option>
            {LEVELS.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="w-topic-f" className={labelCls}>
            Tema
          </label>
          <select id="w-topic-f" className={inputCls} value={topic} onChange={(e) => setTopic(e.target.value)}>
            <option value="">Todos</option>
            {bank.index?.topics.map((t) => (
              <option key={t.id} value={t.id}>
                {t.emoji} {t.es}
              </option>
            ))}
          </select>
        </div>
      </div>

      {!bank.words ? (
        <p className="hand text-ink-faint" role="status">
          abriendo el banco…
        </p>
      ) : results.length === 0 ? (
        <p className="text-sm text-ink-soft">
          {query || level || topic ? 'No hay palabras con esos filtros.' : 'Escribe algo o elige un nivel o un tema.'}
        </p>
      ) : (
        <>
        {free.length > 1 && (
          <button type="button" className="btn btn-ghost !min-h-10 px-3 text-sm" onClick={toggleAll}>
            {allPicked ? 'Desmarcar estas' : `Marcar las ${free.length}`}
          </button>
        )}
        <ul className="max-h-80 space-y-1 overflow-y-auto rounded-2xl border-2 border-rule p-2">
          {results.map((w) => {
            const already = taken.has(termKey(w.en))
            const on = picked.has(w.id)
            return (
              <li key={w.id}>
                <label
                  className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-xl px-2 py-1 ${on ? 'bg-paper-3 ring-2 ring-ink' : ''} ${already ? 'cursor-default opacity-60' : ''}`}
                >
                  <input
                    type="checkbox"
                    className="size-5 shrink-0 accent-ink"
                    checked={on || already}
                    disabled={already}
                    onChange={() => toggle(w)}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="font-semibold">{w.en}</span>{' '}
                    <span className="text-xs text-ink-faint">
                      {w.level} · {posLabel(w.pos)}
                    </span>
                    <span className="block truncate text-sm text-ink-soft">{w.es.slice(0, 3).join(', ')}</span>
                  </span>
                  {already && <span className="text-xs font-semibold text-ink-faint">Ya está</span>}
                </label>
              </li>
            )
          })}
        </ul>
        </>
      )}

      <div aria-live="polite" className="space-y-2">
        {error && <ErrorNote message={error} />}
        {notice && <p className="text-sm font-semibold text-ok">{notice}</p>}
      </div>
      <button type="button" className="btn btn-mark w-full" onClick={submit} disabled={busy || picked.size === 0}>
        <Check className="size-5" aria-hidden="true" />
        {busy ? 'Guardando…' : picked.size === 1 ? 'Añadir 1 palabra' : `Añadir ${picked.size} palabras`}
      </button>
    </div>
  )
}

const EMPTY: Omit<NewItem, 'topic'> = { term: '', definition: '', pos: '', example: '' }

const OneWord = ({ folder, saveMany }: { folder: string; saveMany: SaveMany }) => {
  const [draft, setDraft] = useState(EMPTY)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const set = (patch: Partial<typeof EMPTY>) => setDraft((d) => ({ ...d, ...patch }))

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!draft.term.trim() || !draft.definition.trim()) return setError('Escribe la palabra y su significado.')
    setBusy(true)
    setError(null)
    setNotice(null)
    try {
      setNotice(savedMessage(await saveMany([{ ...draft, topic: folder }])))
      setDraft(EMPTY)
    } catch (err) {
      setError(messageOf(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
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
      <button type="submit" className="btn btn-mark w-full" disabled={busy}>
        {busy ? 'Guardando…' : 'Añadir palabra'}
      </button>
    </form>
  )
}

type Props = {
  /** Carpeta fija (dentro de una carpeta) o null para elegirla aquí. */
  folder: string | null
  folders: string[]
  existing: string[]
  saveMany: SaveMany
  onClose: () => void
}

export const AddWords = ({ folder, folders, existing, saveMany, onClose }: Props) => {
  const [mode, setMode] = useState<Mode>('list')
  const [chosen, setChosen] = useState(folder ?? folders[0] ?? DEFAULT_FOLDER)
  const target = folder ?? chosen
  const options = folders.includes(DEFAULT_FOLDER) ? folders : [...folders, DEFAULT_FOLDER]

  return (
    <section className="card space-y-4 p-5" aria-labelledby="add-title">
      <div className="flex items-start justify-between gap-3">
        <h3 id="add-title" className="text-lg">
          Añadir palabras
        </h3>
        <button type="button" className="btn btn-ghost !min-h-10 px-3 text-sm" onClick={onClose}>
          Cerrar
        </button>
      </div>

      {folder ? (
        <p className="text-sm text-ink-soft">
          Se guardan en la carpeta <span className="mark font-semibold text-ink">{folder}</span>.
        </p>
      ) : (
        <div>
          <label htmlFor="w-folder" className={labelCls}>
            Carpeta
          </label>
          <select id="w-folder" className={inputCls} value={chosen} onChange={(e) => setChosen(e.target.value)}>
            {options.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>
        </div>
      )}

      <div role="group" aria-label="Cómo quieres añadirlas" className="grid grid-cols-3 gap-1 rounded-2xl bg-paper-3 p-1">
        {MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            aria-pressed={mode === m.id}
            onClick={() => setMode(m.id)}
            className={`min-h-11 rounded-xl px-2 text-sm font-semibold ${mode === m.id ? 'bg-mark-yellow text-[#1f2a44]' : 'text-ink-soft'}`}
          >
            {m.label}
          </button>
        ))}
      </div>

      {mode === 'list' && <PasteList folder={target} existing={existing} saveMany={saveMany} />}
      {mode === 'bank' && <BankPicker folder={target} existing={existing} saveMany={saveMany} />}
      {mode === 'one' && <OneWord folder={target} saveMany={saveMany} />}
    </section>
  )
}
