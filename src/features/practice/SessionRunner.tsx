import { RotateCcw, Sparkles } from 'lucide-react'
import { useRef, useState, type ReactNode } from 'react'
import { useProgress } from '../../app/progress'
import { useSettings } from '../../app/settings'
import { showResult } from '../../lib/resultFx'
import { sfx } from '../../lib/sfx'
import { ChoiceCard, OpenCard, type CardResult } from './cards'
import type { Step } from './logic'
import { entryFromStep, ReviewList } from './Review'
import { addMistake, removeMistake } from './storage'
import { ProgressBar } from './ui'

export type StepResult = { step: Step; ok: boolean; given: string }

type Props = {
  steps: Step[]
  /** Feedback inmediato tras cada respuesta. En un examen es false. */
  reveal?: boolean
  /** Suma XP por cada acierto. */
  awardXp?: boolean
  /** 'sync': guarda fallos y borra los que aciertas. 'add': solo guarda. 'off': nada. */
  mistakes?: 'sync' | 'add' | 'off'
  label?: string
  onFinish?: (results: StepResult[]) => void
  /** Si se da, sustituye al resumen por defecto. */
  renderSummary?: (results: StepResult[]) => ReactNode
  onRestart?: () => void
  onExit?: () => void
}

const safe = (fn: () => void) => {
  try {
    fn()
  } catch {
    // El audio puede no estar disponible: no es motivo para romper el ejercicio.
  }
}

export const SessionRunner = ({
  steps,
  reveal = true,
  awardXp = true,
  mistakes = 'sync',
  label = 'Progreso',
  onFinish,
  renderSummary,
  onRestart,
  onExit,
}: Props) => {
  const { addXp } = useProgress()
  const { settings } = useSettings()
  const [index, setIndex] = useState(0)
  const [done, setDone] = useState(false)
  const results = useRef<StepResult[]>([])

  const step = steps[index]

  const checked = useRef<CardResult>({ ok: false, given: '' })

  const onCheck = (r: CardResult) => {
    checked.current = r
    if (reveal && settings.sound) safe(() => (r.ok ? sfx.correct() : sfx.wrong()))
  }

  // La respuesta se puntúa aquí, con lo que marque la persona (en un examen, con la corrección).
  const onNext = (known?: boolean) => {
    const ok = known ?? checked.current.ok
    results.current.push({ step, ok, given: checked.current.given })
    if (ok && awardXp) addXp(step.xp)
    if (step.track) {
      if (!ok && mistakes !== 'off') addMistake(step.id)
      if (ok && mistakes === 'sync') removeMistake(step.id)
    }
    // En un examen (reveal = false) no se dan pistas hasta el final.
    if (reveal) showResult(ok, ok && awardXp ? step.xp : 0)
    if (index + 1 < steps.length) return setIndex(index + 1)
    setDone(true)
    if (settings.sound) safe(sfx.done)
    onFinish?.(results.current)
  }

  if (done) {
    if (renderSummary) return <>{renderSummary(results.current)}</>
    return <Summary results={results.current} awardXp={awardXp} onRestart={onRestart} onExit={onExit} />
  }

  const isLast = index + 1 === steps.length

  return (
    <div>
      <div className="mb-5">
        <p className="mb-1 text-sm font-semibold text-ink-soft">
          {label}: {index + 1} de {steps.length}
        </p>
        <ProgressBar value={index} max={steps.length} label={label} />
      </div>
      {step.kind === 'choice' ? (
        <ChoiceCard key={step.id} q={step.q} reveal={reveal} isLast={isLast} onCheck={onCheck} onNext={onNext} />
      ) : (
        <OpenCard key={step.id} item={step.item} reveal={reveal} isLast={isLast} onCheck={onCheck} onNext={onNext} />
      )}
    </div>
  )
}

const Summary = ({
  results,
  awardXp,
  onRestart,
  onExit,
}: {
  results: StepResult[]
  awardXp: boolean
  onRestart?: () => void
  onExit?: () => void
}) => {
  const right = results.filter((r) => r.ok)
  const wrong = results.filter((r) => !r.ok)
  const xp = awardXp ? right.reduce((sum, r) => sum + r.step.xp, 0) : 0
  const perfect = wrong.length === 0

  return (
    <div>
      <div className="card paper-ruled p-6 text-center">
        <p className="hand text-ink-soft">{perfect ? '¡Sin fallos!' : 'Sesión terminada'}</p>
        <p className="font-display text-5xl">
          {right.length} <span className="text-ink-faint">de {results.length}</span>
        </p>
        {xp > 0 && (
          <p className="mt-2 inline-flex items-center gap-1 font-semibold">
            <Sparkles className="size-4" aria-hidden /> +{xp} XP
          </p>
        )}
        {!perfect && <p className="mt-2 text-ink-soft">Los fallos se guardan en «Repasar mis fallos».</p>}
      </div>

      {wrong.length > 0 && (
        <section className="mt-6" aria-label="Revisión de errores">
          <h2 className="mb-3 text-xl">Para repasar</h2>
          <ReviewList entries={wrong.map((r) => entryFromStep(r.step, r.given))} />
        </section>
      )}

      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        {onRestart && (
          <button type="button" className="btn btn-mark flex-1" onClick={onRestart}>
            <RotateCcw className="size-5" aria-hidden /> Otra vez
          </button>
        )}
        {onExit && (
          <button type="button" className="btn flex-1" onClick={onExit}>
            Volver
          </button>
        )}
      </div>
    </div>
  )
}
