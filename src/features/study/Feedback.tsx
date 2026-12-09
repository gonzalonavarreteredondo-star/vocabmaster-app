import { Check, X } from 'lucide-react'
import { closestAnswer } from '../../lib/answer'
import type { Word } from '../../types'
import type { Result } from './Exercises'
import type { Question } from './questions'
import { SpeakButton } from './SpeakButton'

const WordInfo = ({ word }: { word: Word }) => (
  <div className="mt-3 flex flex-col gap-2 rounded-2xl border border-rule bg-paper-2 p-4">
    <div className="flex items-center gap-3">
      <div className="min-w-0 flex-1">
        <p className="font-display text-xl font-semibold" lang="en">
          {word.en} {word.ipa && <span className="font-sans text-sm font-normal text-ink-soft">{word.ipa}</span>}
        </p>
        <p className="text-ink">{word.es.join(' · ')}</p>
        {word.note && <p className="hand text-ink-soft">{word.note}</p>}
      </div>
      <SpeakButton text={word.en} />
    </div>
    {word.ex && (
      <div className="flex items-center gap-3 border-t border-rule pt-2">
        <p className="min-w-0 flex-1 text-sm text-ink-soft">
          <span lang="en" className="italic">«{word.ex.en}»</span>
          <br />
          {word.ex.es}
        </p>
        <SpeakButton text={word.ex.en} label="Escuchar la frase de ejemplo" />
      </div>
    )}
  </div>
)

/** Región aria-live: el lector de pantalla anuncia el resultado en cuanto se comprueba. */
export const Feedback = ({ q, result }: { q: Question; result: Result | null }) => (
  <div aria-live="polite" role="status">
    {result && q.kind === 'match' && (
      <p className={`flex items-center gap-2 font-semibold ${result.mistakes ? 'text-bad' : 'text-ok'}`}>
        {result.mistakes ? <X className="size-5" aria-hidden /> : <Check className="size-5" aria-hidden />}
        {result.mistakes
          ? `${result.mistakes} ${result.mistakes === 1 ? 'fallo' : 'fallos'}: repasaremos esas palabras al final.`
          : '¡Todas a la primera!'}
      </p>
    )}

    {result && (q.kind === 'choice' || q.kind === 'type' || q.kind === 'listen' || q.kind === 'cloze') && (
      <div>
        {result.verdict === 'correct' && (
          <p className="flex items-center gap-2 text-lg font-semibold text-ok">
            <Check className="size-5" aria-hidden />
            <span className="mark" style={{ '--mark': 'var(--color-mark-green)' } as React.CSSProperties}>
              ¡Correcto!
            </span>
          </p>
        )}
        {result.verdict === 'typo' && (
          <p className="flex flex-wrap items-center gap-x-2 text-lg font-semibold text-ok">
            <Check className="size-5" aria-hidden />
            Casi: era
            <span className="mark text-ink" lang="en" style={{ '--mark': 'var(--color-mark-yellow)' } as React.CSSProperties}>
              {('accepted' in q && closestAnswer(result.given, q.accepted)) || q.answer}
            </span>
          </p>
        )}
        {result.verdict === 'wrong' && (
          <div className="flex flex-col gap-1">
            <p className="flex items-center gap-2 font-semibold text-bad">
              <X className="size-5" aria-hidden />
              No era esa
              {result.given && (
                <s className="font-normal text-ink-soft decoration-bad decoration-2">{result.given}</s>
              )}
            </p>
            <p className="hand text-4xl text-bad" aria-label={`La respuesta correcta es ${q.answer}`}>
              {q.answer}
            </p>
          </div>
        )}
        {result.verdict !== 'correct' && <WordInfo word={q.word} />}
        {result.verdict === 'correct' && q.word.ex && (
          <p className="mt-2 text-sm text-ink-soft" lang="en">
            «{q.word.ex.en}»
          </p>
        )}
      </div>
    )}
  </div>
)
