import { ArrowLeft, Check, Loader2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { useAuth } from '../../app/auth'
import { useSettings } from '../../app/settings'
import { LEVELS } from '../../config'
import { supabase } from '../../lib/supabase'
import { loadIndex, type WordIndex } from '../../lib/words'
import type { Level } from '../../types'
import { isRight, ONBOARDED_KEY, PLACEMENT, placeLevel } from './placement'

const GOALS = [
  { id: 'travel', emoji: '🧳', label: 'Viajar', hint: 'Moverme, pedir, charlar con gente' },
  { id: 'work', emoji: '💼', label: 'Trabajo', hint: 'Correos, reuniones, entrevistas' },
  { id: 'study', emoji: '🎓', label: 'Estudios o exámenes', hint: 'Colegio, universidad, certificados' },
  { id: 'hobby', emoji: '🎬', label: 'Por gusto', hint: 'Series, música, juegos, curiosidad' },
] as const

const FEELINGS: { level: Level; label: string }[] = [
  { level: 'A1', label: 'Empiezo casi de cero' },
  { level: 'A2', label: 'Entiendo frases sencillas' },
  { level: 'B1', label: 'Me defiendo en una conversación' },
  { level: 'B2', label: 'Hablo con bastante soltura' },
  { level: 'C1', label: 'Tengo un nivel muy alto' },
]

const LEVEL_NAME: Record<Level, string> = {
  A1: 'principiante',
  A2: 'básico',
  B1: 'intermedio',
  B2: 'intermedio alto',
  C1: 'avanzado',
  C2: 'dominio',
}

const AMOUNTS = [
  { n: 5, label: '5 palabras', hint: 'Tranquilo, ~5 minutos' },
  { n: 10, label: '10 palabras', hint: 'Lo más habitual' },
  { n: 20, label: '20 palabras', hint: 'Para ir a tope' },
] as const

const STEPS = 5


const choiceClass = (on: boolean) =>
  `flex min-h-14 w-full items-center gap-3 rounded-2xl border-2 px-4 py-3 text-left ${
    on ? 'border-ink bg-mark-yellow text-[#1f2a44]' : 'border-rule bg-paper'
  }`

export const OnboardingPage = () => {
  const navigate = useNavigate()
  const { session, userId, refreshProfile } = useAuth()
  const { settings, update } = useSettings()

  const [step, setStep] = useState(0)
  const [goal, setGoal] = useState<string | null>(null)
  const [feeling, setFeeling] = useState<Level | null>(null)
  const [phase, setPhase] = useState<'intro' | 'running' | 'result'>('intro')
  const [qi, setQi] = useState(0)
  const [right, setRight] = useState<boolean[]>([])
  const [level, setLevel] = useState<Level>(settings.level)
  const [topics, setTopics] = useState<string[]>(settings.topics)
  const [perDay, setPerDay] = useState(settings.newPerDay)
  const [index, setIndex] = useState<WordIndex | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    loadIndex().then(setIndex).catch(() => setIndex(null))
  }, [])

  const toggleTopic = (id: string) => setTopics((t) => (t.includes(id) ? t.filter((x) => x !== id) : [...t, id]))

  const answer = (picked: number | null) => {
    const ok = picked !== null && isRight(PLACEMENT[qi], picked)
    const next = [...right, ok]
    setRight(next)
    if (qi + 1 < PLACEMENT.length) return setQi(qi + 1)
    setLevel(placeLevel(PLACEMENT, next))
    setPhase('result')
  }

  // Atajos de teclado en el test: 1-4 eligen, 0 o N = "No lo sé".
  const testRunning = step === 2 && phase === 'running'
  useEffect(() => {
    if (!testRunning) return
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return
      const n = Number(e.key)
      if (n >= 1 && n <= PLACEMENT[qi].options.length) answer(n - 1)
      else if (e.key === '0' || e.key.toLowerCase() === 'n') answer(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const back = () => {
    if (step === 2 && phase !== 'intro') {
      setPhase('intro')
      setQi(0)
      setRight([])
      return
    }
    setStep((s) => Math.max(0, s - 1))
  }

  const skipTest = () => {
    if (feeling) setLevel(feeling)
    setStep(3)
  }

  const finish = async () => {
    setSaving(true)
    update({ level, topics, newPerDay: perDay })
    localStorage.setItem(ONBOARDED_KEY, '1')
    if (session) {
      await supabase
        .from('profiles')
        .update({ cefr_level: level, learning_goal: goal, onboarding_completed: true })
        .eq('id', userId)
      await refreshProfile()
    }
    navigate('/aprender', { replace: true })
  }

  const pct = Math.round(((step + (step === 2 && phase === 'result' ? 1 : 0)) / STEPS) * 100)
  const question = PLACEMENT[qi]

  const canNext =
    (step === 0 && goal !== null) || (step === 1 && feeling !== null) || step === 3 || step === 4

  const onNext = () => {
    if (step === 1 && feeling) setLevel(feeling)
    if (step === 4) return void finish()
    setStep((s) => s + 1)
  }

  const showFooter = step !== 2

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-lg flex-col px-4 pt-[max(1rem,env(safe-area-inset-top))]">
      <header className="flex items-center gap-3 pb-4">
        <button
          type="button"
          className="btn btn-ghost min-w-12 px-0"
          onClick={back}
          disabled={step === 0}
          aria-label="Paso anterior"
        >
          <ArrowLeft className="size-6" aria-hidden />
        </button>
        <div
          role="progressbar"
          aria-label="Progreso de la bienvenida"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={pct}
          className="h-3 flex-1 overflow-hidden rounded-full bg-paper-3"
        >
          <div className="h-full rounded-full bg-mark-green transition-[width] duration-300" style={{ width: `${Math.max(pct, 6)}%` }} />
        </div>
        <span className="w-12 text-right text-sm font-semibold text-ink-soft">
          {Math.min(step + 1, STEPS)}/{STEPS}
        </span>
      </header>

      <main className="flex-1 pb-32">
        {step === 0 && (
          <section aria-labelledby="t0">
            <h1 id="t0" className="text-3xl font-black">¿Para qué quieres aprender inglés?</h1>
            <p className="mt-2 text-ink-soft">Así elegimos mejor las palabras. Puedes cambiarlo cuando quieras.</p>
            <div role="radiogroup" aria-labelledby="t0" className="mt-5 space-y-3">
              {GOALS.map((g) => (
                <button key={g.id} type="button" role="radio" aria-checked={goal === g.id} className={choiceClass(goal === g.id)} onClick={() => setGoal(g.id)}>
                  <span className="text-2xl" aria-hidden>{g.emoji}</span>
                  <span>
                    <span className="block font-bold">{g.label}</span>
                    <span className={`block text-sm ${goal === g.id ? 'text-[#1f2a44]' : 'text-ink-soft'}`}>{g.hint}</span>
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}

        {step === 1 && (
          <section aria-labelledby="t1">
            <h1 id="t1" className="text-3xl font-black">¿Cómo te defiendes ahora?</h1>
            <p className="mt-2 text-ink-soft">Sin examen: tu sensación vale. Después podrás hacer un test corto.</p>
            <div role="radiogroup" aria-labelledby="t1" className="mt-5 space-y-3">
              {FEELINGS.map((f) => (
                <button key={f.level} type="button" role="radio" aria-checked={feeling === f.level} className={choiceClass(feeling === f.level)} onClick={() => setFeeling(f.level)}>
                  <span className="font-bold">{f.label}</span>
                </button>
              ))}
            </div>
          </section>
        )}

        {step === 2 && phase === 'intro' && (
          <section aria-labelledby="t2">
            <h1 id="t2" className="text-3xl font-black">Test rápido de nivel</h1>
            <p className="mt-2 text-ink-soft">
              8 preguntas de vocabulario y gramática, de fácil a difícil. Dura unos 2 minutos. Si no sabes una, pulsa “No lo sé”: no pasa nada.
            </p>
            <div className="mt-6 grid gap-3">
              <button type="button" className="btn btn-primary" onClick={() => setPhase('running')}>Hacer el test</button>
              <button type="button" className="btn" onClick={skipTest}>Saltar y usar mi nivel</button>
            </div>
          </section>
        )}

        {step === 2 && phase === 'running' && (
          <section aria-labelledby="tq">
            <p className="hand text-ink-soft">pregunta {qi + 1} de {PLACEMENT.length}</p>
            <h1 id="tq" className="mt-1 text-3xl font-black">{question.prompt}</h1>
            <div className="mt-5 space-y-3">
              {question.options.map((o, i) => (
                <button key={o} type="button" className={choiceClass(false)} onClick={() => answer(i)}>
                  <span className="grid size-8 shrink-0 place-items-center rounded-full border-2 border-rule text-sm font-bold" aria-hidden>
                    {i + 1}
                  </span>
                  <span className="text-lg font-semibold">{o}</span>
                </button>
              ))}
              <button type="button" className="btn btn-ghost w-full" onClick={() => answer(null)}>No lo sé</button>
            </div>
          </section>
        )}

        {step === 2 && phase === 'result' && (
          <section aria-labelledby="tr" aria-live="polite">
            <p className="hand text-ink-soft">tu nivel de partida</p>
            <h1 id="tr" className="mt-1 text-5xl font-black"><span className="mark" style={{ '--mark': 'var(--color-mark-green)' } as React.CSSProperties}>{level}</span></h1>
            <p className="mt-2 text-lg">Nivel {LEVEL_NAME[level]}. Has acertado {right.filter(Boolean).length} de {PLACEMENT.length}.</p>
            <p className="mt-4 text-ink-soft">¿Te parece demasiado fácil o difícil? Cámbialo aquí:</p>
            <div role="radiogroup" aria-label="Nivel" className="mt-2 flex flex-wrap gap-2">
              {LEVELS.map((l) => (
                <button key={l} type="button" role="radio" aria-checked={level === l} onClick={() => setLevel(l)}
                  className={`min-h-12 min-w-14 rounded-full border-2 px-4 font-bold ${level === l ? 'border-ink bg-mark-yellow text-[#1f2a44]' : 'border-rule bg-paper-2'}`}>
                  {l}
                </button>
              ))}
            </div>
            <button type="button" className="btn btn-primary mt-6 w-full" onClick={() => setStep(3)}>Continuar</button>
          </section>
        )}

        {step === 3 && (
          <section aria-labelledby="t3">
            <h1 id="t3" className="text-3xl font-black">¿Qué temas te interesan?</h1>
            <p className="mt-2 text-ink-soft">Elige los que quieras (o ninguno y vemos de todo).</p>
            <div className="mt-5 flex flex-wrap gap-2">
              {index?.topics.map((t) => {
                const on = topics.includes(t.id)
                return (
                  <button key={t.id} type="button" aria-pressed={on} onClick={() => toggleTopic(t.id)}
                    className={`inline-flex min-h-12 items-center gap-2 rounded-full border-2 px-4 font-semibold ${on ? 'border-ink bg-mark-yellow text-[#1f2a44]' : 'border-rule bg-paper-2'}`}>
                    {on ? <Check className="size-4" aria-hidden /> : <span aria-hidden>{t.emoji}</span>}
                    {t.es}
                  </button>
                )
              })}
              {!index && <p className="hand text-ink-faint">cargando temas…</p>}
            </div>
          </section>
        )}

        {step === 4 && (
          <section aria-labelledby="t4">
            <h1 id="t4" className="text-3xl font-black">¿Cuántas palabras nuevas al día?</h1>
            <p className="mt-2 text-ink-soft">Mejor poco y todos los días. Siempre podrás cambiarlo en tu perfil.</p>
            <div role="radiogroup" aria-labelledby="t4" className="mt-5 space-y-3">
              {AMOUNTS.map((a) => (
                <button key={a.n} type="button" role="radio" aria-checked={perDay === a.n} className={choiceClass(perDay === a.n)} onClick={() => setPerDay(a.n)}>
                  <span>
                    <span className="block font-bold">{a.label}</span>
                    <span className={`block text-sm ${perDay === a.n ? 'text-[#1f2a44]' : 'text-ink-soft'}`}>{a.hint}</span>
                  </span>
                </button>
              ))}
            </div>
            {!session && (
              <p className="mt-5 text-sm text-ink-soft">
                Estás sin cuenta: tu progreso se guardará solo en este dispositivo. Puedes crear una cuenta cuando quieras desde tu perfil.
              </p>
            )}
          </section>
        )}
      </main>

      {showFooter && (
        <div className="fixed inset-x-0 bottom-0 border-t border-rule bg-paper/95 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur">
          <div className="mx-auto max-w-lg">
            <button type="button" className="btn btn-primary w-full" disabled={!canNext || saving} onClick={onNext}>
              {saving && <Loader2 className="size-5 animate-spin" aria-hidden />}
              {step === 4 ? 'Empezar mi primera sesión' : 'Siguiente'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
