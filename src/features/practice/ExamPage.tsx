import { Sparkles } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { useProgress } from '../../app/progress'
import { useSettings } from '../../app/settings'
import { loadUpTo } from '../../lib/words'
import { entryFromStep, ReviewList } from './Review'
import {
  buildExam,
  choiceStep,
  EXAM_SIZES,
  formatScore,
  openStep,
  scoreOver10,
  scoreVerdict,
  type ExamQuestion,
  type Step,
} from './logic'
import { SessionRunner, type StepResult } from './SessionRunner'
import { saveExam, useExamHistory } from './storage'
import { Page, PageHeader } from './ui'

const KIND_NAMES: Record<string, string> = {
  grammar: 'Gramática',
  rephrasing: 'Rephrasing',
  vocab: 'Vocabulario',
}

const toStep = (e: ExamQuestion): Step => {
  if (e.kind === 'rephrasing') return openStep(e.item)
  // Las palabras del banco no entran en «Repasar mis fallos»: ya tienen su propio repaso.
  return choiceStep(e.q, e.kind === 'grammar')
}

const kindOf = (step: Step) => (step.kind === 'open' ? 'rephrasing' : step.id.startsWith('vocab-') ? 'vocab' : 'grammar')

type Attempt = { steps: Step[]; id: number }

const ExamResults = ({
  results,
  xp,
  onAgain,
  onExit,
}: {
  results: StepResult[]
  xp: number
  onAgain: () => void
  onExit: () => void
}) => {
  const correct = results.filter((r) => r.ok).length
  const score = scoreOver10(correct, results.length)
  const wrong = results.filter((r) => !r.ok)
  const kinds = Object.keys(KIND_NAMES).filter((k) => results.some((r) => kindOf(r.step) === k))

  return (
    <div>
      <div className="card paper-ruled p-6 text-center">
        <p className="hand text-ink-soft">{scoreVerdict(score)}</p>
        <p className="font-display text-6xl">
          <span className={score >= 5 ? 'mark' : ''}>{formatScore(score)}</span>
          <span className="text-2xl text-ink-faint"> / 10</span>
        </p>
        <p className="mt-2">
          {correct} de {results.length} bien
        </p>
        {xp > 0 && (
          <p className="mt-2 inline-flex items-center gap-1 font-semibold">
            <Sparkles className="size-4" aria-hidden /> +{xp} XP
          </p>
        )}
      </div>

      <ul className="mt-4 grid grid-cols-3 gap-2 text-center text-sm">
        {kinds.map((k) => {
          const of = results.filter((r) => kindOf(r.step) === k)
          return (
            <li key={k} className="card p-3">
              <span className="block text-ink-soft">{KIND_NAMES[k]}</span>
              <span className="font-display text-xl">
                {of.filter((r) => r.ok).length}/{of.length}
              </span>
            </li>
          )
        })}
      </ul>

      {wrong.length > 0 ? (
        <section className="mt-6" aria-label="Revisión de errores">
          <h2 className="mb-3 text-xl">Revisión de errores</h2>
          <ReviewList entries={wrong.map((r) => entryFromStep(r.step, r.given))} />
          <p className="mt-3 text-sm text-ink-soft">
            Las de gramática y rephrasing se han guardado en «Repasar mis fallos».
          </p>
        </section>
      ) : (
        <p className="hand mt-6 text-center text-ok">¡Examen perfecto, sin un solo fallo!</p>
      )}

      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <button type="button" className="btn btn-mark flex-1" onClick={onAgain}>
          Hacer otro examen
        </button>
        <button type="button" className="btn flex-1" onClick={onExit}>
          Volver
        </button>
      </div>
    </div>
  )
}

export const ExamPage = () => {
  const { settings } = useSettings()
  const { addXp } = useProgress()
  const navigate = useNavigate()
  const history = useExamHistory()
  const [size, setSize] = useState<number>(10)
  const [loading, setLoading] = useState(false)
  const [attempt, setAttempt] = useState<Attempt | null>(null)
  const [earnedXp, setEarnedXp] = useState(0)

  const start = async () => {
    setLoading(true)
    const words = await loadUpTo(settings.level).catch(() => [])
    const exam = buildExam(size, settings.level, words)
    setAttempt({ steps: exam.map(toStep), id: Date.now() })
    setLoading(false)
  }

  const finish = (results: StepResult[]) => {
    const correct = results.filter((r) => r.ok).length
    const xp = results.filter((r) => r.ok).reduce((sum, r) => sum + r.step.xp, 0)
    setEarnedXp(xp)
    if (xp > 0) addXp(xp)
    saveExam({
      date: new Date().toISOString(),
      level: settings.level,
      total: results.length,
      correct,
      score: scoreOver10(correct, results.length),
    })
  }

  if (attempt) {
    return (
      <Page>
        <PageHeader title={`Examen de ${attempt.steps.length} preguntas`} />
        <SessionRunner
          key={attempt.id}
          steps={attempt.steps}
          reveal={false}
          awardXp={false}
          mistakes="add"
          label="Pregunta"
          onFinish={finish}
          renderSummary={(results) => (
            <ExamResults
              results={results}
              xp={earnedXp}
              onAgain={() => setAttempt(null)}
              onExit={() => navigate('/practica')}
            />
          )}
        />
      </Page>
    )
  }

  return (
    <Page>
      <PageHeader title="Examen">
        Mezcla gramática, rephrasing y vocabulario de tu nivel ({settings.level}). No verás si aciertas hasta el
        final, como en un examen de verdad.
      </PageHeader>

      <fieldset>
        <legend className="mb-2 font-semibold">¿Cuántas preguntas?</legend>
        <div className="grid grid-cols-3 gap-3">
          {EXAM_SIZES.map((n) => (
            <button
              key={n}
              type="button"
              aria-pressed={size === n}
              onClick={() => setSize(n)}
              className={`btn ${size === n ? 'btn-mark' : ''}`}
            >
              {n}
            </button>
          ))}
        </div>
      </fieldset>

      <button type="button" className="btn btn-primary mt-6 w-full" disabled={loading} onClick={start}>
        {loading ? 'Preparando el examen…' : `Empezar examen de ${size}`}
      </button>

      <section className="mt-8" aria-labelledby="exam-history">
        <h2 id="exam-history" className="mb-3 text-xl">
          Tus últimos exámenes
        </h2>
        {history.length === 0 ? (
          <p className="card p-4 text-ink-soft">Todavía no has hecho ninguno.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {history.slice(0, 8).map((h) => (
              <li key={h.date} className="card flex items-center gap-3 p-3">
                <span className="font-display text-2xl">{formatScore(h.score)}</span>
                <span className="flex-1 text-sm text-ink-soft">
                  {h.correct} de {h.total} · nivel {h.level}
                </span>
                <time className="text-sm text-ink-faint" dateTime={h.date}>
                  {new Date(h.date).toDateString() === new Date().toDateString() ? 'hoy' : new Date(h.date).toLocaleDateString('es-ES')}
                </time>
              </li>
            ))}
          </ul>
        )}
      </section>
    </Page>
  )
}
