import type { Question } from './questions'
import { SpeakButton } from './SpeakButton'
import { posLabel } from '../../lib/words'

type FlashQ = Extract<Question, { kind: 'flashcard' }>

type Props = { q: FlashQ; flipped: boolean; onFlip: () => void }

/**
 * Tarjeta que gira en 3D (CSS). El botón transparente de debajo recibe el toque;
 * los botones de audio quedan por encima. Con "reducir movimiento" el giro es instantáneo (regla global de index.css).
 */
export const FlashCard = ({ q, flipped, onFlip }: Props) => {
  const { word, direction, intro } = q
  const showEnglishFront = intro || direction === 'en-es'
  const face = 'pointer-events-none col-start-1 row-start-1 flex flex-col items-center justify-center gap-3 rounded-[var(--radius-card)] border border-rule p-6 text-center paper-ruled'
  const hidden = { backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' } as const

  const english = (
    <>
      <p className="font-display text-4xl font-semibold md:text-5xl">{word.en}</p>
      <p className="flex items-center gap-2 text-ink-soft">
        {word.ipa && <span>{word.ipa}</span>}
        <span className="chip">{posLabel(word.pos)}</span>
      </p>
    </>
  )
  const spanish = (
    <>
      <p className="font-display text-3xl font-semibold md:text-4xl">
        <span className="mark" style={{ '--mark': 'var(--color-mark-yellow)' } as React.CSSProperties}>
          {word.es[0]}
        </span>
      </p>
      {word.es.length > 1 && <p className="text-ink-soft">también: {word.es.slice(1).join(', ')}</p>}
      {word.note && <p className="hand text-ink-soft">{word.note}</p>}
    </>
  )

  return (
    <div className="relative" style={{ perspective: '1200px' }}>
      <button
        type="button"
        data-card
        onClick={onFlip}
        aria-pressed={flipped}
        aria-label={flipped ? 'Girar la tarjeta para ver el anverso' : 'Girar la tarjeta para ver la traducción'}
        className="absolute inset-0 z-0 rounded-[var(--radius-card)]"
      />
      <div
        className="grid min-h-72 pointer-events-none"
        style={{
          transformStyle: 'preserve-3d',
          transition: 'transform 500ms ease',
          transform: flipped ? 'rotateY(180deg)' : 'none',
        }}
      >
        <div className={face} style={hidden} aria-hidden={flipped}>
          {showEnglishFront ? english : spanish}
          {showEnglishFront && (
            <SpeakButton text={word.en} disabled={flipped} className="pointer-events-auto relative z-10" />
          )}
          {intro && word.ex && <p className="mt-1 max-w-sm text-ink-soft italic">«{word.ex.en}»</p>}
          <p className="hand text-ink-faint">toca para girar</p>
        </div>
        <div className={face} style={{ ...hidden, transform: 'rotateY(180deg)' }} aria-hidden={!flipped}>
          {showEnglishFront ? spanish : english}
          {!showEnglishFront && (
            <SpeakButton text={word.en} disabled={!flipped} className="pointer-events-auto relative z-10" />
          )}
          {word.ex && (
            <div className="mt-1 max-w-sm text-ink-soft">
              <p className="italic">«{word.ex.en}»</p>
              <p className="text-sm">{word.ex.es}</p>
              <SpeakButton
                text={word.ex.en}
                disabled={!flipped}
                label="Escuchar la frase de ejemplo"
                className="pointer-events-auto relative z-10 mx-auto mt-2"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
