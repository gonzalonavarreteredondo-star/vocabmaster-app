import { Check, X } from 'lucide-react'
import { useEffect, useRef, type FormEvent } from 'react'
import { useSettings } from '../../app/settings'
import { speak } from '../../lib/speech'
import { revealsAnswer } from '../../lib/answer'
import type { Question } from './questions'
import { SpeakButton } from './SpeakButton'
import { posLabel } from '../../lib/words'

export type Result = { verdict: 'correct' | 'typo' | 'wrong'; given: string; mistakes?: number }

type ChoiceQ = Extract<Question, { kind: 'choice' }>
type TypedQ = Extract<Question, { kind: 'type' | 'listen' | 'cloze' }>

const finePointer = () => typeof matchMedia !== 'undefined' && matchMedia('(pointer: fine)').matches

/* ───────────── Elegir (reconocer) ───────────── */

type ChoiceProps = { q: ChoiceQ; selected: number | null; result: Result | null; onSelect: (i: number) => void }

export const ChoiceExercise = ({ q, selected, result, onSelect }: ChoiceProps) => {
  const english = q.direction === 'en-es'
  return (
    <section aria-labelledby="q-title" className="flex flex-col gap-5">
      <div className="card paper-ruled flex flex-col items-center gap-2 p-6 text-center">
        <p id="q-title" className="hand text-ink-soft">
          {english ? '¿Qué significa?' : '¿Cómo se dice en inglés?'}
        </p>
        <p className="font-display text-4xl font-semibold" lang={english ? 'en' : 'es'}>
          {q.prompt}
        </p>
        <div className="flex items-center gap-2 text-ink-soft">
          {english && q.word.ipa && <span>{q.word.ipa}</span>}
          <span className="chip">{posLabel(q.word.pos)}</span>
        </div>
        {q.word.note && !(english && revealsAnswer(q.word.note, q.word.es)) && <p className="hand text-ink-soft">{q.word.note}</p>}
        {english && <SpeakButton text={q.word.en} />}
      </div>

      <div role="group" aria-label="Opciones" className="flex flex-col gap-3">
        {q.options.map((o, i) => {
          const chosen = selected === i
          const checked = result !== null
          const state = checked
            ? o.correct
              ? 'border-ok bg-mark-green/40'
              : chosen
                ? 'border-bad bg-paper-2'
                : 'border-rule opacity-60'
            : chosen
              ? 'border-ink bg-mark-yellow/50'
              : 'border-rule bg-paper hover:bg-paper-2'
          return (
            <button
              key={o.text}
              type="button"
              data-option
              data-selected={chosen}
              aria-pressed={chosen}
              aria-disabled={checked}
              onClick={() => !checked && onSelect(i)}
              className={`flex min-h-14 w-full items-center gap-3 rounded-2xl border-2 px-4 py-3 text-left text-lg font-semibold transition-colors ${state}`}
            >
              <kbd className="hidden size-6 shrink-0 place-items-center rounded-md border border-rule bg-paper-2 text-xs text-ink-soft md:grid">
                {i + 1}
              </kbd>
              <span className={`flex-1 ${checked && chosen && !o.correct ? 'line-through decoration-bad decoration-2' : ''}`}>{o.text}</span>
              {checked && o.correct && (
                <>
                  <Check className="size-5 text-ok" aria-hidden />
                  <span className="sr-only">(correcta)</span>
                </>
              )}
              {checked && chosen && !o.correct && (
                <>
                  <X className="size-5 text-bad" aria-hidden />
                  <span className="sr-only">(tu respuesta, incorrecta)</span>
                </>
              )}
            </button>
          )
        })}
      </div>
    </section>
  )
}

/* ───────────── Escribir: traducir, oír o completar ───────────── */

type TypedProps = {
  q: TypedQ
  value: string
  result: Result | null
  onChange: (v: string) => void
  onSubmit: () => void
}

const Blank = ({ q, result, value }: { q: Extract<TypedQ, { kind: 'cloze' }>; result: Result | null; value: string }) => (
  <p className="font-display text-2xl leading-relaxed md:text-3xl" lang="en">
    {q.before}
    <span
      className={`mx-1 inline-block min-w-24 border-b-2 px-1 text-center align-baseline ${
        result ? (result.verdict === 'wrong' ? 'border-bad text-bad' : 'border-ok text-ok') : 'border-ink'
      }`}
    >
      {result ? q.answer : value || '\u00a0'}
    </span>
    {q.after}
  </p>
)

export const TypedExercise = ({ q, value, result, onChange, onSubmit }: TypedProps) => {
  const { settings } = useSettings()
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (finePointer()) input.current?.focus()
  }, [])

  // Escucha automática al abrir el ejercicio de oír (llegamos tras un toque, así que el navegador la permite).
  useEffect(() => {
    if (q.kind !== 'listen') return
    const t = setTimeout(() => speak(q.word.en, settings.accent, settings.speechRate), 250)
    return () => clearTimeout(t)
  }, [q, settings.accent, settings.speechRate])

  const english = q.kind !== 'type' || q.direction === 'es-en'
  const submit = (e: FormEvent) => {
    e.preventDefault()
    onSubmit()
  }

  return (
    <section aria-labelledby="q-title" className="flex flex-col gap-5">
      <div className="card paper-ruled flex flex-col items-center gap-3 p-6 text-center">
        {q.kind === 'type' && (
          <>
            <p id="q-title" className="hand text-ink-soft">
              {q.direction === 'en-es' ? 'Escríbelo en español' : 'Escríbelo en inglés'}
            </p>
            <p className="font-display text-4xl font-semibold" lang={q.direction === 'en-es' ? 'en' : 'es'}>
              {q.prompt}
            </p>
            <div className="flex items-center gap-2 text-ink-soft">
              {q.direction === 'en-es' && q.word.ipa && <span>{q.word.ipa}</span>}
              <span className="chip">{posLabel(q.word.pos)}</span>
            </div>
            {q.word.note && !revealsAnswer(q.word.note, q.accepted) && <p className="hand text-ink-soft">{q.word.note}</p>}
            {q.direction === 'en-es' && <SpeakButton text={q.word.en} />}
          </>
        )}
        {q.kind === 'listen' && (
          <>
            <p id="q-title" className="hand text-ink-soft">
              Escucha y escribe lo que oyes
            </p>
            <div className="flex items-center gap-3">
              <SpeakButton text={q.word.en} label="Escuchar la palabra" className="btn-mark size-16" />
              <SpeakButton text={q.word.en} slow />
            </div>
            <span className="chip">{posLabel(q.word.pos)}</span>
            {!result && <p className="text-sm text-ink-soft">Pista: significa «{q.word.es[0]}»</p>}
          </>
        )}
        {q.kind === 'cloze' && (
          <>
            <p id="q-title" className="hand text-ink-soft">
              Completa la frase
            </p>
            <Blank q={q} result={result} value={value} />
            {q.hint && <p className="text-ink-soft">{q.hint}</p>}
          </>
        )}
      </div>

      <form onSubmit={submit} className="flex flex-col gap-2">
        <label htmlFor="answer" className="text-sm font-semibold text-ink-soft">
          Tu respuesta
        </label>
        <input
          id="answer"
          ref={input}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          readOnly={result !== null}
          lang={english ? 'en' : 'es'}
          autoComplete="off"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="done"
          className={`min-h-14 w-full rounded-2xl border-2 bg-paper px-4 text-base font-semibold ${
            result ? (result.verdict === 'wrong' ? 'border-bad' : 'border-ok') : 'border-ink'
          }`}
        />
      </form>
    </section>
  )
}
