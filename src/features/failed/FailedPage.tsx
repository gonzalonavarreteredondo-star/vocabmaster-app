import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { useProgress } from '../../app/progress'
import { failedWordIds } from '../../lib/progress'
import { loadAll } from '../../lib/words'
import type { Word } from '../../types'
import { stepById, type Step } from '../practice/logic'
import { useMistakeIds } from '../practice/storage'
import { EmptyNote } from '../practice/ui'
import { SpeakButton } from '../study/SpeakButton'

const TABS = [
  { id: 'vocabulary', label: 'Vocabulary' },
  { id: 'grammar', label: 'Grammar' },
] as const

type Tab = (typeof TABS)[number]['id']

const promptOf = (s: Step) => (s.kind === 'choice' ? s.q.prompt : s.item.original)

const VocabularyList = () => {
  const { progress } = useProgress()
  const ids = failedWordIds(progress)
  const [words, setWords] = useState<Word[] | null>(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    let cancelled = false
    loadAll().then(
      (all) => !cancelled && setWords(all),
      () => !cancelled && setError(true),
    )
    return () => {
      cancelled = true
    }
  }, [])

  if (ids.length === 0) return <EmptyNote>No tienes palabras falladas.</EmptyNote>
  if (error) return <p className="card p-4 text-bad">No se han podido cargar las palabras. Revisa tu conexión y recarga.</p>
  if (!words) return <p className="hand text-ink-faint">buscando en el cuaderno…</p>

  const byId = new Map(words.map((w) => [w.id, w]))
  const failed = ids
    .flatMap((id) => byId.get(id) ?? [])
    .sort((a, b) => (progress.mistakes[b.id] ?? 0) - (progress.mistakes[a.id] ?? 0))

  return (
    <>
      <Link to="/aprender?source=mistakes" className="btn btn-primary w-full">
        Repasar palabras
      </Link>
      <ul className="card mt-4 divide-y divide-rule px-4">
        {failed.map((w) => (
          <li key={w.id} className="flex items-center gap-3 py-3">
            <div className="min-w-0 flex-1">
              <p className="font-semibold" lang="en">
                {w.en}
              </p>
              <p className="text-sm text-ink-soft">{w.es.join(' · ')}</p>
            </div>
            <span className="chip">
              {progress.mistakes[w.id]} {progress.mistakes[w.id] === 1 ? 'fallo' : 'fallos'}
            </span>
            <SpeakButton text={w.en} />
          </li>
        ))}
      </ul>
    </>
  )
}

const GrammarFailedList = () => {
  const ids = useMistakeIds()
  const steps = ids.flatMap((id) => stepById(id) ?? [])

  if (steps.length === 0) return <EmptyNote>No tienes frases ni ejercicios fallados.</EmptyNote>

  return (
    <>
      <Link to="/practica/repasar" className="btn btn-primary w-full">
        Repasar ejercicios
      </Link>
      <ul className="card mt-4 divide-y divide-rule px-4">
        {steps.map((s) => (
          <li key={s.id} className="py-3" lang="en">
            {promptOf(s)}
          </li>
        ))}
      </ul>
    </>
  )
}

export const FailedPage = () => {
  const [tab, setTab] = useState<Tab>('vocabulary')
  const counts: Record<Tab, number> = {
    vocabulary: failedWordIds(useProgress().progress).length,
    grammar: useMistakeIds().length,
  }

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-4xl font-black">
        <span className="mark">Falladas</span>
      </h1>
      <div role="tablist" aria-label="Tipo de fallo" className="mt-4 grid grid-cols-2 gap-2">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`min-h-12 rounded-2xl border-2 font-semibold ${
              tab === t.id ? 'border-ink bg-mark-yellow text-[#1f2a44]' : 'border-rule bg-paper-2 text-ink-soft'
            }`}
          >
            {t.label} ({counts[t.id]})
          </button>
        ))}
      </div>
      <div role="tabpanel" className="mt-4">
        {tab === 'vocabulary' ? <VocabularyList /> : <GrammarFailedList />}
      </div>
    </div>
  )
}
