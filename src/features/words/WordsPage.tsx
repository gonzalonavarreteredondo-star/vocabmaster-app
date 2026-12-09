import { Search, X } from 'lucide-react'
import { useCallback, useDeferredValue, useEffect, useMemo, useState } from 'react'
import { useLocation } from 'react-router'
import { useProgress } from '../../app/progress'
import { useSettings } from '../../app/settings'
import { LEVELS } from '../../config'
import { canSpeak } from '../../lib/speech'
import { loadAll, loadIndex, type WordIndex } from '../../lib/words'
import type { Word } from '../../types'
import { WordRow } from './WordRow'
import { WordSheet } from './WordSheet'
import { filterWords, statusOf, type Filters, type StatusFilter } from './wordsFilter'

const PAGE_SIZE = 40

const STATUSES: { id: StatusFilter; label: string }[] = [
  { id: 'all', label: 'Todas' },
  { id: 'new', label: 'Nuevas' },
  { id: 'learning', label: 'Aprendiendo' },
  { id: 'learned', label: 'Aprendidas' },
  { id: 'mistakes', label: 'Con fallos' },
]

const INITIAL: Filters = { query: '', level: 'all', topic: 'all', status: 'all' }

type Loaded = { words: Word[]; index: WordIndex }

const selectClass =
  'min-h-12 w-full rounded-2xl border-2 border-rule bg-paper px-3 text-base font-semibold text-ink'

export const WordsPage = () => {
  const { progress } = useProgress()
  const { settings } = useSettings()
  const [data, setData] = useState<Loaded | null>(null)
  const [failed, setFailed] = useState(false)
  const [filters, setFilters] = useState<Filters>(INITIAL)
  const [shown, setShown] = useState(PAGE_SIZE)
  const [open, setOpen] = useState<Word | null>(null)
  const { hash } = useLocation()

  useEffect(() => {
    let cancelled = false
    Promise.all([loadAll(), loadIndex()])
      .then(([words, index]) => !cancelled && setData({ words, index }))
      .catch(() => !cancelled && setFailed(true))
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (data && hash === '#creditos') document.getElementById('creditos')?.scrollIntoView()
  }, [data, hash])

  const patch = (p: Partial<Filters>) => {
    setFilters((f) => ({ ...f, ...p }))
    setShown(PAGE_SIZE)
  }

  const deferredFilters = useDeferredValue(filters)
  const results = useMemo(
    () => (data ? filterWords(data.words, deferredFilters, progress) : []),
    [data, deferredFilters, progress],
  )

  const onOpen = useCallback((w: Word) => setOpen(w), [])
  const onClose = useCallback(() => setOpen(null), [])
  const speaks = canSpeak()
  const hasFilters = filters.query || filters.level !== 'all' || filters.topic !== 'all' || filters.status !== 'all'

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-4xl font-black">
        <span className="mark">Palabras</span>
      </h1>
      <p className="mt-2 text-ink-soft">
        {data ? `${data.index.total.toLocaleString('es-ES')} palabras en el banco.` : 'Tu banco de vocabulario.'} Busca en inglés
        o en español.
      </p>

      <form role="search" className="mt-4" onSubmit={(e) => e.preventDefault()}>
        <label htmlFor="word-search" className="sr-only">
          Buscar palabra
        </label>
        <div className="relative">
          <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-ink-faint" aria-hidden />
          <input
            id="word-search"
            type="search"
            value={filters.query}
            onChange={(e) => patch({ query: e.target.value })}
            placeholder="house, casa, viajar…"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            className="min-h-12 w-full rounded-2xl border-2 border-ink bg-paper pl-12 pr-12 text-base"
          />
          {filters.query && (
            <button
              type="button"
              className="absolute right-1 top-1/2 grid size-11 -translate-y-1/2 place-items-center"
              onClick={() => patch({ query: '' })}
              aria-label="Borrar búsqueda"
            >
              <X className="size-5" aria-hidden />
            </button>
          )}
        </div>

        <div className="mt-3 grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="f-level" className="mb-1 block text-sm font-semibold text-ink-soft">
              Nivel
            </label>
            <select
              id="f-level"
              className={selectClass}
              value={filters.level}
              onChange={(e) => patch({ level: e.target.value as Filters['level'] })}
            >
              <option value="all">Todos</option>
              {LEVELS.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="f-topic" className="mb-1 block text-sm font-semibold text-ink-soft">
              Tema
            </label>
            <select id="f-topic" className={selectClass} value={filters.topic} onChange={(e) => patch({ topic: e.target.value })}>
              <option value="all">Todos</option>
              {data?.index.topics.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.emoji} {t.es}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div role="group" aria-label="Estado" className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0">
          {STATUSES.map((s) => {
            const on = filters.status === s.id
            return (
              <button
                key={s.id}
                type="button"
                aria-pressed={on}
                onClick={() => patch({ status: s.id })}
                className={`min-h-11 shrink-0 rounded-full border-2 px-4 font-semibold ${
                  on ? 'border-ink bg-mark-yellow text-[#1f2a44]' : 'border-rule bg-paper-2 text-ink-soft'
                }`}
              >
                {s.label}
              </button>
            )
          })}
        </div>
      </form>

      <div aria-live="polite" className="mt-4 flex items-center justify-between text-sm text-ink-soft">
        <span>{data ? `${results.length.toLocaleString('es-ES')} ${results.length === 1 ? 'palabra' : 'palabras'}` : ''}</span>
        {hasFilters && (
          <button type="button" className="min-h-11 font-semibold underline" onClick={() => patch(INITIAL)}>
            Quitar filtros
          </button>
        )}
      </div>

      {failed && (
        <p className="card mt-4 p-4 text-bad">
          <span className="hand mr-1">vaya…</span> No se ha podido cargar el banco de palabras. Comprueba tu conexión y recarga la
          página.
        </p>
      )}
      {!data && !failed && <p className="hand mt-6 text-ink-faint">buscando en el cuaderno…</p>}

      {data && results.length === 0 && (
        <div className="card mt-4 p-6 text-center">
          <p className="hand text-2xl">nada por aquí</p>
          <p className="mt-1 text-ink-soft">Prueba con otra palabra o quita algún filtro.</p>
        </div>
      )}

      {results.length > 0 && (
        <ul className="card mt-2 px-4">
          {results.slice(0, shown).map((w) => (
            <WordRow
              key={w.id}
              word={w}
              status={statusOf(w.id, progress)}
              accent={settings.accent}
              rate={settings.speechRate}
              canSpeak={speaks}
              onOpen={onOpen}
            />
          ))}
        </ul>
      )}

      {results.length > shown && (
        <div className="mt-4 text-center">
          <button type="button" className="btn" onClick={() => setShown((n) => n + PAGE_SIZE)}>
            Mostrar más ({(results.length - shown).toLocaleString('es-ES')} restantes)
          </button>
        </div>
      )}

      {data && data.index.credits.length > 0 && (
        <footer id="creditos" className="mt-10 border-t border-rule pt-4 text-sm text-ink-faint">
          <h2 className="mb-1 text-base font-bold text-ink-soft">Créditos</h2>
          <ul className="space-y-1">
            {data.index.credits.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
        </footer>
      )}

      {open && data && (
        <WordSheet word={open} status={statusOf(open.id, progress)} topics={data.index.topics} onClose={onClose} />
      )}
    </div>
  )
}
