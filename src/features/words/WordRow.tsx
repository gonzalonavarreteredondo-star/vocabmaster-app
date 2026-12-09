import { Volume2 } from 'lucide-react'
import { memo } from 'react'
import { speak } from '../../lib/speech'
import type { Word } from '../../types'
import type { WordStatus } from './wordsFilter'
import { posLabel } from '../../lib/words'

export const STATUS_LABEL: Record<WordStatus, string> = {
  new: 'Nueva',
  learning: 'Aprendiendo',
  learned: 'Aprendida',
  mistakes: 'Con fallos',
}

const STATUS_COLOR: Record<WordStatus, string> = {
  new: 'bg-paper-3',
  learning: 'bg-mark-blue',
  learned: 'bg-mark-green',
  mistakes: 'bg-mark-pink',
}

type Props = {
  word: Word
  status: WordStatus
  accent: string
  rate: number
  canSpeak: boolean
  onOpen: (word: Word) => void
}

const WordRowBase = ({ word, status, accent, rate, canSpeak, onOpen }: Props) => (
  <li className="flex items-stretch gap-1 border-b border-rule last:border-b-0">
    <button
      type="button"
      onClick={() => onOpen(word)}
      className="flex min-h-16 min-w-0 flex-1 flex-col justify-center gap-0.5 py-2 text-left"
      aria-label={`${word.en}: ${word.es.join(', ')}. Ver ficha`}
    >
      <span className="flex flex-wrap items-baseline gap-x-2">
        <span className="font-display text-xl font-bold">{word.en}</span>
        {word.ipa && <span className="text-sm text-ink-faint">{word.ipa}</span>}
        <span className="text-sm italic text-ink-faint">{posLabel(word.pos)}</span>
      </span>
      <span className="truncate text-ink-soft">{word.es.join(', ')}</span>
      <span className="mt-0.5 flex gap-1.5">
        <span className="chip px-2 py-0 text-xs">{word.level}</span>
        <span className={`chip px-2 py-0 text-xs ${STATUS_COLOR[status]} ${status === 'new' ? '' : 'text-[#1f2a44]'}`}>
          {STATUS_LABEL[status]}
        </span>
      </span>
    </button>
    {canSpeak && (
      <button
        type="button"
        className="btn btn-ghost my-2 min-w-12 self-center px-0"
        onClick={() => speak(word.en, accent, rate)}
        aria-label={`Escuchar ${word.en}`}
      >
        <Volume2 className="size-5" aria-hidden />
      </button>
    )}
  </li>
)

export const WordRow = memo(WordRowBase)
