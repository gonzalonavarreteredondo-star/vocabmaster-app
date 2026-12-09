import { BookOpenCheck, Layers, Volume2, X } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { Link } from 'react-router'
import { useSettings } from '../../app/settings'
import { canSpeak, speak } from '../../lib/speech'
import type { WordIndex } from '../../lib/words'
import type { Word } from '../../types'
import { STATUS_LABEL } from './WordRow'
import type { WordStatus } from './wordsFilter'
import { posLabel } from '../../lib/words'

type Props = {
  word: Word
  status: WordStatus
  topics: WordIndex['topics']
  onClose: () => void
}

/** Ficha de una palabra: hoja inferior en móvil, tarjeta centrada en escritorio. */
export const WordSheet = ({ word, status, topics, onClose }: Props) => {
  const { settings } = useSettings()
  const closeRef = useRef<HTMLButtonElement>(null)
  const opener = useRef<Element | null>(null)

  useEffect(() => {
    opener.current = document.activeElement
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prevOverflow
      if (opener.current instanceof HTMLElement) opener.current.focus()
    }
  }, [onClose])

  const topicId = word.topics[0]
  const topic = topics.find((t) => t.id === topicId)

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center md:items-center">
      <button
        type="button"
        aria-label="Cerrar"
        tabIndex={-1}
        className="absolute inset-0 cursor-default bg-ink/40"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="word-sheet-title"
        className="card relative max-h-[88dvh] w-full max-w-lg overflow-y-auto rounded-b-none p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] md:rounded-b-[var(--radius-card)]"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 id="word-sheet-title" className="break-words text-4xl font-black">
              <span className="mark">{word.en}</span>
            </h2>
            <p className="mt-2 text-ink-soft">
              {word.ipa && <span className="mr-2">{word.ipa}</span>}
              <span className="italic">{posLabel(word.pos)}</span>
            </p>
          </div>
          <button ref={closeRef} type="button" className="btn btn-ghost min-w-12 px-0" onClick={onClose} aria-label="Cerrar ficha">
            <X className="size-6" aria-hidden />
          </button>
        </div>

        <p className="mt-4 text-2xl font-semibold">{word.es.join(', ')}</p>

        <div className="mt-3 flex flex-wrap gap-2">
          <span className="chip">{word.level}</span>
          {topic && (
            <span className="chip">
              {topic.emoji} {topic.es}
            </span>
          )}
          <span className="chip">{STATUS_LABEL[status]}</span>
        </div>

        {word.note && (
          <p className="mt-4 rounded-2xl bg-paper-2 p-3 text-ink-soft">
            <span className="hand mr-1 text-ink">ojo:</span>
            {word.note}
          </p>
        )}

        {word.ex && (
          <div className="mt-4 border-l-4 border-mark-blue pl-3">
            <p className="text-lg">{word.ex.en}</p>
            <p className="text-ink-soft">{word.ex.es}</p>
          </div>
        )}

        <div className="mt-5 grid gap-3">
          {canSpeak() && (
            <button
              type="button"
              className="btn"
              onClick={() => speak(word.en, settings.accent, settings.speechRate)}
            >
              <Volume2 className="size-5" aria-hidden /> Escuchar
            </button>
          )}
          {topicId && (
            <Link className="btn btn-primary" to={`/aprender?source=topic&topic=${encodeURIComponent(topicId)}`}>
              <BookOpenCheck className="size-5" aria-hidden /> Estudiar este tema{topic ? `: ${topic.es}` : ''}
            </Link>
          )}
          <Link className="btn btn-mark" to={`/aprender?source=level&level=${word.level}`}>
            <Layers className="size-5" aria-hidden /> Estudiar el nivel {word.level}
          </Link>
        </div>
      </div>
    </div>
  )
}
