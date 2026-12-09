import { X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { useAuth } from '../../app/auth'
import { useProgress } from '../../app/progress'
import { useSettings } from '../../app/settings'
import { todayKey } from '../../lib/progress'
import { canSpeak } from '../../lib/speech'
import { loadAll, loadLevel, loadUpTo } from '../../lib/words'
import type { Word } from '../../types'
import { EmptyState } from './EmptyState'
import { ChoiceExercise, TypedExercise } from './Exercises'
import { Feedback } from './Feedback'
import { FlashCard } from './FlashCard'
import { MatchRound } from './MatchRound'
import { buildIndexes, type WordIndexes } from './questions'
import { countIntroducedToday, readIntroducedIds } from './newToday'
import { SessionSummary } from './SessionSummary'
import {
  countPending,
  parseStudyParams,
  planTasks,
  selectWords,
  type PendingCounts,
  type StudyParams,
  type Task,
} from './session'
import { useStudyRunner } from './useStudyRunner'

/* ───────────── Salir con confirmación ───────────── */

const LeaveDialog = ({ onStay, onLeave }: { onStay: () => void; onLeave: () => void }) => {
  const stay = useRef<HTMLButtonElement>(null)
  const leave = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    stay.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onStay()
      if (e.key === 'Tab') {
        // Foco atrapado entre los dos botones mientras el diálogo está abierto.
        e.preventDefault()
        ;(document.activeElement === stay.current ? leave : stay).current?.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onStay])

  return (
    <div className="fixed inset-0 z-50 grid place-items-end bg-ink/40 p-4 sm:place-items-center">
      <div role="dialog" aria-modal="true" aria-labelledby="leave-title" className="card w-full max-w-sm p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <h2 id="leave-title" className="text-2xl">
          ¿Salir de la ronda?
        </h2>
        <p className="mt-2 text-ink-soft">Lo que ya has respondido está guardado. Lo que falta, lo dejamos para otro rato.</p>
        <div className="mt-5 flex flex-col gap-3">
          <button ref={stay} type="button" className="btn btn-primary w-full" onClick={onStay}>
            Seguir estudiando
          </button>
          <button ref={leave} type="button" className="btn w-full" onClick={onLeave}>
            Salir
          </button>
        </div>
      </div>
    </div>
  )
}

/* ───────────── Una ronda ───────────── */

type Plan = { tasks: Task[]; counts: PendingCounts; canListen: boolean }

type RunnerProps = { plan: Plan; idx: WordIndexes; params: StudyParams; onAnother: () => void }

const Runner = ({ plan, idx, params, onAnother }: RunnerProps) => {
  const navigate = useNavigate()
  const { settings } = useSettings()
  const r = useStudyRunner({
    tasks: plan.tasks,
    idx,
    direction: settings.direction,
    canListen: plan.canListen,
    source: params.source,
    sound: settings.sound,
  })
  const [leaving, setLeaving] = useState(false)
  const primaryRef = useRef<HTMLButtonElement>(null)
  const { question: q } = r

  // Tras comprobar, el foco pasa a "Continuar": Enter sigue avanzando y el lector de pantalla lo anuncia.
  useEffect(() => {
    if (r.result) primaryRef.current?.focus()
  }, [r.result])

  // Atajos de escritorio: 1-4 elige opción, Enter comprueba/continúa, Espacio gira la tarjeta.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (leaving || r.done || e.metaKey || e.ctrlKey || e.altKey) return
      const el = e.target instanceof HTMLElement ? e.target : null
      const inField = el?.tagName === 'INPUT' || el?.tagName === 'TEXTAREA' || el?.tagName === 'SELECT'
      const onButton = el?.tagName === 'BUTTON' || el?.tagName === 'A'
      if (e.key === 'Enter') {
        if (e.repeat) return e.preventDefault()
        // En la tarjeta, Enter avanza (no la vuelve a girar); en otros botones, el navegador hace su clic.
        if (inField || (onButton && el?.dataset.selected !== 'true' && el?.dataset.card === undefined)) return
        e.preventDefault()
        r.primary()
      } else if (e.key === ' ' && !inField && !onButton && q?.kind === 'flashcard') {
        e.preventDefault()
        r.flip()
      } else if (/^[1-4]$/.test(e.key) && !inField && q?.kind === 'choice' && !r.result) {
        const i = Number(e.key) - 1
        if (i < q.options.length) r.setChoice(i)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  if (r.done) {
    const review = r.stats.failedIds.flatMap((id) => idx.byId.get(id) ?? [])
    return <SessionSummary stats={r.stats} review={review} sound={settings.sound} onAnother={onAnother} />
  }
  if (!q) return null

  const close = () => (r.stats.answered > 0 ? setLeaving(true) : navigate('/'))
  const last = r.index + 1 >= r.total

  let label = 'Comprobar'
  let disabled = false
  if (q.kind === 'flashcard') label = !r.flipped ? (q.intro ? 'Ver traducción' : 'Girar tarjeta') : 'Continuar'
  else if (r.result) label = last ? 'Terminar' : 'Continuar'
  else if (q.kind === 'match') {
    label = 'Continuar'
    disabled = true
  }
  else if (q.kind === 'choice') disabled = r.choice === null
  else disabled = !r.value.trim()
  if (q.kind === 'flashcard' && r.flipped && q.intro && last) label = 'Terminar'

  const selfGrade = q.kind === 'flashcard' && !q.intro && r.flipped

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-20 border-b border-rule bg-paper/95 px-4 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <div className="mx-auto flex max-w-xl items-center gap-3">
          <button type="button" className="btn btn-ghost size-12 shrink-0 px-0" onClick={close} aria-label="Cerrar la ronda">
            <X className="size-6" aria-hidden />
          </button>
          <div
            role="progressbar"
            aria-label="Progreso de la ronda"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={r.progressPct}
            className="h-3 flex-1 overflow-hidden rounded-full bg-paper-3"
          >
            <div className="h-full rounded-full bg-mark-green transition-[width] duration-300" style={{ width: `${r.progressPct}%` }} />
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-4 px-4 py-6">
        {q.kind === 'flashcard' && q.intro && <p className="hand text-center text-ink-soft">Palabra nueva</p>}
        {r.task?.retry && <p className="hand text-center text-ink-soft">Vamos otra vez con esta</p>}

        {q.kind === 'flashcard' && <FlashCard key={q.key} q={q} flipped={r.flipped} onFlip={r.flip} />}
        {q.kind === 'choice' && <ChoiceExercise key={q.key} q={q} selected={r.choice} result={r.result} onSelect={r.setChoice} />}
        {(q.kind === 'type' || q.kind === 'listen' || q.kind === 'cloze') && (
          <TypedExercise key={q.key} q={q} value={r.value} result={r.result} onChange={r.setValue} onSubmit={r.primary} />
        )}
        {q.kind === 'match' && (
          <MatchRound key={q.key} seed={q.key} pairs={q.pairs} onDone={r.finishMatch} done={r.result !== null} />
        )}

        <Feedback q={q} result={r.result} />
      </main>

      <footer className="sticky bottom-0 z-20 border-t border-rule bg-paper/95 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3">
        <div className="mx-auto max-w-xl">
          {selfGrade ? (
            <div className="grid grid-cols-2 gap-3">
              <button type="button" className="btn min-h-14 text-lg" onClick={() => r.gradeCard(false)}>
                Aún no
              </button>
              <button type="button" className="btn btn-primary min-h-14 text-lg" onClick={() => r.gradeCard(true)}>
                La sabía
              </button>
            </div>
          ) : (
            <button ref={primaryRef} type="button" className="btn btn-primary min-h-14 w-full text-lg" disabled={disabled} onClick={r.primary}>
              {label}
            </button>
          )}
        </div>
      </footer>

      {leaving && <LeaveDialog onStay={() => setLeaving(false)} onLeave={() => navigate('/')} />}
    </div>
  )
}

const Round = ({ words, idx, params, onAnother }: { words: Word[]; idx: WordIndexes; params: StudyParams; onAnother: () => void }) => {
  const { progress } = useProgress()
  const { settings } = useSettings()
  const { userId } = useAuth()

  // La sesión se construye una sola vez por ronda: no cambia aunque el progreso se actualice con cada respuesta.
  const [plan] = useState<Plan>(() => {
    const now = Date.now()
    const dayKey = todayKey()
    const introducedToday = countIntroducedToday(progress.cards, readIntroducedIds(userId, dayKey), dayKey)
    const selection = selectWords({
      words,
      cards: progress.cards,
      mistakes: progress.mistakes,
      params,
      userLevel: settings.level,
      topics: settings.topics,
      newPerDay: settings.newPerDay,
      introducedToday,
      now,
      dayKey,
    })
    const canListen = canSpeak()
    return {
      tasks: planTasks({ selection, cards: progress.cards, mode: params.mode, canListen, seed: `${dayKey}:${now}` }),
      counts: countPending(words, progress.cards, settings.newPerDay, introducedToday, now),
      canListen,
    }
  })

  if (plan.tasks.length === 0) {
    return <EmptyState source={params.source} counts={plan.counts} newPerDay={settings.newPerDay} bankEmpty={words.length === 0} />
  }
  return <Runner plan={plan} idx={idx} params={params} onAnother={onAnother} />
}

/* ───────────── Página: carga de palabras ───────────── */

const readClassDeck = (): Word[] => {
  try {
    const deck: unknown = JSON.parse(sessionStorage.getItem('spiki:class-deck') ?? '[]')
    return Array.isArray(deck) ? (deck as Word[]) : []
  } catch {
    return []
  }
}

type Load = { status: 'loading' } | { status: 'error' } | { status: 'ready'; words: Word[] }

export const StudyPage = () => {
  const [search] = useSearchParams()
  const { settings } = useSettings()
  const { synced } = useProgress()
  const params = useMemo(() => parseStudyParams(search), [search])
  const [load, setLoad] = useState<Load>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)
  const [round, setRound] = useState(0)

  const { source, level: filterLevel } = params
  useEffect(() => {
    let cancelled = false
    setLoad({ status: 'loading' })
    const request =
      source === 'class'
        ? Promise.resolve(readClassDeck())
        : source === 'mistakes'
          ? loadAll()
          : source === 'level' && filterLevel
            ? loadLevel(filterLevel)
            : loadUpTo(settings.level)
    request.then(
      (words) => !cancelled && setLoad({ status: 'ready', words }),
      () => !cancelled && setLoad({ status: 'error' }),
    )
    return () => {
      cancelled = true
    }
  }, [source, filterLevel, settings.level, attempt])

  const words = load.status === 'ready' ? load.words : null
  const idx = useMemo(() => (words ? buildIndexes(words) : null), [words])

  if (load.status === 'error') {
    return (
      <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 px-4 text-center">
        <h1 className="text-3xl">No hemos podido cargar las palabras</h1>
        <p className="text-ink-soft">Revisa tu conexión e inténtalo de nuevo.</p>
        <button type="button" className="btn btn-primary w-full" onClick={() => setAttempt((a) => a + 1)}>
          Reintentar
        </button>
        <Link to="/" className="btn w-full">
          Volver al inicio
        </Link>
      </main>
    )
  }
  // Esperamos al progreso de la nube: si no, la ronda se plantearía con tarjetas viejas.
  if (!words || !idx || !synced) {
    return (
      <div className="grid min-h-dvh place-items-center" role="status">
        <span className="hand text-ink-faint">preparando tu ronda…</span>
      </div>
    )
  }
  return <Round key={round} words={words} idx={idx} params={params} onAnother={() => setRound((n) => n + 1)} />
}
