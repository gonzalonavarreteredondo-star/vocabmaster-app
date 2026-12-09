import { Check, ChevronRight, Pause, Play, Volume2, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router'
import { useProgress } from '../../app/progress'
import { useSettings } from '../../app/settings'
import { LEVELS } from '../../config'
import { canSpeak, speak } from '../../lib/speech'
import type { ListeningScenario } from '../../types'
import { LISTENING_SCENARIOS } from './content'
import { choiceStep, gradeOpen, isRight, parseScript, scriptWordCount, type ScriptSentence } from './logic'
import { SessionRunner } from './SessionRunner'
import { LevelChip, MARK_GREEN, Page, PageHeader } from './ui'

const RATES = [0.75, 1, 1.15] as const
const GAP_XP = 3

// ---------- Lista ----------

export const ListeningList = () => {
  const { settings } = useSettings()
  return (
    <Page>
      <PageHeader title="Listening">
        {LISTENING_SCENARIOS.length} audios de A1 a C1. Escucha frase a frase, rellena los huecos y contesta a las
        preguntas.
      </PageHeader>
      {LEVELS.map((level) => {
        const items = LISTENING_SCENARIOS.filter((s) => s.level === level)
        if (!items.length) return null
        return (
          <section key={level} className="mb-6" aria-labelledby={`l-${level}`}>
            <h2 id={`l-${level}`} className="mb-2 flex items-center gap-2 text-xl">
              Nivel {level}
              {level === settings.level && <span className="chip bg-mark-yellow text-[#1f2a44]">Tu nivel</span>}
            </h2>
            <ul className="flex flex-col gap-2">
              {items.map((s) => (
                <li key={s.id}>
                  <Link to={`/practica/escucha/${s.id}`} className="card flex min-h-16 items-center gap-3 p-4">
                    <span className="flex-1">
                      <span className="block font-semibold">{s.title}</span>
                      <span className="text-sm text-ink-soft">
                        {scriptWordCount(s.script)} palabras · {s.gaps.length} huecos · {s.questions.length} preguntas
                      </span>
                    </span>
                    <ChevronRight className="size-5 text-ink-faint" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )
      })}
    </Page>
  )
}

// ---------- Reproductor por frases ----------

const useSentencePlayer = (sentences: string[], lang: string, rate: number) => {
  const [current, setCurrent] = useState<number | null>(null)
  const [playing, setPlaying] = useState(false)
  const token = useRef(0)
  const timer = useRef<number | undefined>(undefined)

  const halt = () => {
    token.current++
    window.clearInterval(timer.current)
    if (canSpeak()) speechSynthesis.cancel()
  }

  useEffect(() => halt, [])

  const run = (i: number, chain: boolean, mine: number) => {
    if (i >= sentences.length || token.current !== mine) {
      setPlaying(false)
      setCurrent(null)
      return
    }
    setCurrent(i)
    speak(sentences[i], lang, rate)
    let ticks = 0
    let started = false
    window.clearInterval(timer.current)
    // speak() no avisa del final: se vigila speechSynthesis para encadenar la siguiente frase.
    timer.current = window.setInterval(() => {
      if (token.current !== mine) return window.clearInterval(timer.current)
      ticks++
      if (speechSynthesis.speaking || speechSynthesis.pending) started = true
      else if (started || ticks > 15) {
        window.clearInterval(timer.current)
        if (chain) run(i + 1, true, mine)
        else {
          setPlaying(false)
          setCurrent(null)
        }
      }
    }, 200)
  }

  const start = (from: number, chain: boolean) => {
    halt()
    const mine = token.current
    setPlaying(true)
    run(from, chain, mine)
  }

  return {
    current,
    playing,
    supported: canSpeak(),
    playAll: () => start(0, true),
    playOne: (i: number) => start(i, false),
    stop: () => {
      halt()
      setPlaying(false)
      setCurrent(null)
    },
  }
}

// ---------- Huecos ----------

type GapAnswers = Record<number, string>

const Sentence = ({
  sentence,
  index,
  active,
  scenario,
  answers,
  checked,
  onChange,
  onPlay,
  canPlay,
}: {
  sentence: ScriptSentence
  index: number
  active: boolean
  scenario: ListeningScenario
  answers: GapAnswers
  checked: boolean
  onChange: (gap: number, value: string) => void
  onPlay: () => void
  canPlay: boolean
}) => (
  <li className={`flex items-start gap-2 rounded-xl p-2 ${active ? 'bg-mark-yellow/40' : ''}`}>
    <button
      type="button"
      className="btn btn-ghost size-11 min-h-11 shrink-0 p-0"
      onClick={onPlay}
      disabled={!canPlay}
      aria-label={`Escuchar la frase ${index + 1}`}
    >
      <Volume2 className="size-5" aria-hidden />
    </button>
    <p className="min-w-0 flex-1 text-lg leading-10" lang="en">
      {sentence.speaker && <span className="mr-2 text-sm font-semibold text-ink-soft">{sentence.speaker}:</span>}
      {sentence.parts.map((part, i) => {
        if (part.type === 'text') return <span key={i}>{part.text}</span>
        const gap = scenario.gaps.find((g) => g.index === part.index)
        if (!gap) return <span key={i}>{part.spoken}</span>
        const typed = answers[part.index] ?? ''
        if (!checked) {
          const width = Math.max(...gap.answer.accept.map((a) => a.length), 5) + 2
          return (
            <input
              key={i}
              value={typed}
              onChange={(e) => onChange(part.index, e.target.value)}
              aria-label={`Hueco ${part.index + 1}`}
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
              className="mx-1 inline-block min-h-11 max-w-full border-b-2 border-ink bg-paper-2 px-2 text-center text-base"
              style={{ width: `${width}ch` }}
            />
          )
        }
        const ok = isRight(gradeOpen(typed, gap.answer.accept))
        return ok ? (
          <span key={i} className="mark mx-1 font-semibold text-ok" style={MARK_GREEN}>
            {typed.trim() || part.spoken}
          </span>
        ) : (
          <span key={i} className="mx-1">
            <span className="text-bad line-through decoration-2">{typed.trim() || '…'}</span>{' '}
            <span className="hand text-ok">{part.spoken}</span>
          </span>
        )
      })}
    </p>
  </li>
)

// ---------- Ejercicio ----------

export const ListeningPage = () => {
  const { id } = useParams()
  const scenario = LISTENING_SCENARIOS.find((s) => s.id === id)
  if (!scenario) return <Navigate to="/practica/escucha" replace />
  return <ListeningExercise key={scenario.id} scenario={scenario} />
}

const ListeningExercise = ({ scenario }: { scenario: ListeningScenario }) => {
  const { settings } = useSettings()
  const { addXp } = useProgress()
  const navigate = useNavigate()
  const [rate, setRate] = useState<number>(1)
  const [answers, setAnswers] = useState<GapAnswers>({})
  const [checked, setChecked] = useState(false)
  const [showQuestions, setShowQuestions] = useState(false)
  const [round, setRound] = useState(0)

  const sentences = useMemo(() => parseScript(scenario.script), [scenario])
  const player = useSentencePlayer(
    useMemo(() => sentences.map((s) => s.spoken), [sentences]),
    settings.accent,
    rate,
  )
  const steps = useMemo(() => scenario.questions.map((q) => choiceStep(q)), [scenario])

  const gapRights = scenario.gaps.filter((g) => isRight(gradeOpen(answers[g.index] ?? '', g.answer.accept))).length
  const needed = Math.ceil((scenario.gaps.length * 2) / 3)

  const check = () => {
    player.stop()
    setChecked(true)
    if (gapRights >= needed) addXp(GAP_XP)
  }

  return (
    <Page>
      <PageHeader title={scenario.title} back="/practica/escucha" backLabel="Listening">
        <LevelChip level={scenario.level} />
      </PageHeader>

      <section className="card p-4" aria-label="Reproductor">
        {player.supported ? (
          <>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                className="btn btn-mark"
                onClick={player.playing ? player.stop : player.playAll}
              >
                {player.playing ? <Pause className="size-5" aria-hidden /> : <Play className="size-5" aria-hidden />}
                {player.playing ? 'Parar' : 'Escuchar todo'}
              </button>
              <div role="group" aria-label="Velocidad" className="flex gap-2">
                {RATES.map((r) => (
                  <button
                    key={r}
                    type="button"
                    aria-pressed={rate === r}
                    onClick={() => setRate(r)}
                    className={`chip min-h-11 px-4 ${rate === r ? 'border-ink bg-mark-yellow text-[#1f2a44]' : ''}`}
                  >
                    {r}×
                  </button>
                ))}
              </div>
            </div>
            <p className="mt-2 text-sm text-ink-soft">
              También puedes tocar el altavoz de cada frase. Acento: {settings.accent}.
            </p>
          </>
        ) : (
          <p className="text-ink-soft">
            Este navegador no puede reproducir voz. Puedes leer el guion y rellenar los huecos igualmente.
          </p>
        )}
      </section>

      <section className="paper-ruled mt-4 rounded-2xl border border-rule p-3" aria-label="Guion con huecos">
        <ul className="flex flex-col gap-1">
          {sentences.map((s, i) => (
            <Sentence
              key={i}
              sentence={s}
              index={i}
              active={player.current === i}
              scenario={scenario}
              answers={answers}
              checked={checked}
              onChange={(gap, value) => setAnswers((a) => ({ ...a, [gap]: value }))}
              onPlay={() => player.playOne(i)}
              canPlay={player.supported}
            />
          ))}
        </ul>
      </section>

      <div aria-live="polite" className="mt-4">
        {checked && (
          <p
            className={`flex items-center gap-2 rounded-2xl border-2 p-4 font-semibold ${gapRights === scenario.gaps.length ? 'border-ok text-ok' : 'border-rule'}`}
          >
            {gapRights === scenario.gaps.length ? (
              <Check className="size-5" aria-hidden />
            ) : (
              <X className="size-5 text-bad" aria-hidden />
            )}
            {gapRights} de {scenario.gaps.length} huecos bien
            {gapRights >= needed && ` · +${GAP_XP} XP`}
          </p>
        )}
      </div>

      {!checked ? (
        <button type="button" className="btn btn-primary mt-4 w-full" onClick={check}>
          Comprobar los huecos
        </button>
      ) : (
        !showQuestions && (
          <button type="button" className="btn btn-primary mt-4 w-full" onClick={() => setShowQuestions(true)}>
            Ir a las {scenario.questions.length} preguntas
          </button>
        )
      )}

      {showQuestions && (
        <section className="mt-8" aria-label="Preguntas de comprensión">
          <h2 className="mb-4 text-2xl">Comprensión</h2>
          <SessionRunner
            key={round}
            steps={steps}
            label="Pregunta"
            onRestart={() => setRound(round + 1)}
            onExit={() => navigate('/practica/escucha')}
          />
        </section>
      )}
    </Page>
  )
}
