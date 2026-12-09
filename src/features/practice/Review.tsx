import { X } from 'lucide-react'
import { fillGap } from './cards'
import type { Step } from './logic'

export type ReviewEntry = {
  id: string
  prompt: string
  given: string
  correct: string
  explain?: string
}

export const entryFromStep = (step: Step, given: string): ReviewEntry => {
  if (step.kind === 'choice') {
    return {
      id: step.id,
      prompt: step.q.prompt,
      given,
      correct: step.q.correct.map((i) => step.q.options[i]).join(' / '),
      explain: step.q.explain,
    }
  }
  const { before, after, answer } = fillGap(step.item.gapped, step.item.answer.accept[0])
  return {
    id: step.id,
    prompt: `${step.item.original}${step.item.keyword ? `  [${step.item.keyword}]` : ''}`,
    given,
    correct: `${before}${answer}${after}`,
    explain: step.item.explain,
  }
}

/** Revisión de errores: lo que contestaste tachado en rojo y la corrección escrita a mano. */
export const ReviewList = ({ entries }: { entries: ReviewEntry[] }) => (
  <ol className="flex flex-col gap-3">
    {entries.map((e) => (
      <li key={e.id} className="card p-4">
        <p className="font-semibold">{e.prompt}</p>
        <p className="mt-2 flex items-start gap-2 text-bad">
          <X className="mt-1 size-4 shrink-0" aria-hidden />
          <span>
            <span className="sr-only">Tu respuesta: </span>
            <span className="line-through decoration-2">{e.given || '(en blanco)'}</span>
          </span>
        </p>
        <p className="hand mt-1 text-ok">
          <span className="sr-only">Respuesta correcta: </span>
          {e.correct}
        </p>
        {e.explain && <p className="mt-2 text-sm text-ink-soft">{e.explain}</p>}
      </li>
    ))}
  </ol>
)
