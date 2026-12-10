import { Check, X } from 'lucide-react'
import { useEffect, useId, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react'
import type { ChoiceQuestion, RephrasingItem } from '../../types'
import { closestAnswer, normalize } from '../../lib/answer'
import { GradeButtons } from '../study/GradeButtons'
import { gradeOpen, isRight, shuffle } from './logic'
import { MARK_GREEN } from './ui'

export type CardResult = { ok: boolean; given: string }

/** Barra de acción pegada abajo, por encima de la barra de navegación del móvil. */
const ActionBar = ({ children }: { children: ReactNode }) => (
  <div className="sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] z-10 -mx-4 mt-5 border-t border-rule bg-paper px-4 py-3 md:bottom-0 md:mx-0 md:rounded-2xl md:border">
    {children}
  </div>
)

// Al aparecer, se desplaza a la vista: en el móvil quedaba tapada por el botón fijo de abajo.
const scrollIntoView = (el: HTMLDivElement | null) =>
  el?.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })

const Feedback = ({ ok, children }: { ok: boolean; children: ReactNode }) => (
  <div
    ref={scrollIntoView}
    className={`mt-4 scroll-mb-44 rounded-2xl border-2 p-4 ${ok ? 'border-ok' : 'border-bad'}`}
    style={{ background: 'var(--color-paper-2)' }}
  >
    <p className={`flex items-center gap-2 font-semibold ${ok ? 'text-ok' : 'text-bad'}`}>
      {ok ? <Check className="size-5" aria-hidden /> : <X className="size-5" aria-hidden />}
      {ok ? '¡Correcto!' : 'No era esa'}
    </p>
    {children}
  </div>
)

const isTyping = (e: KeyboardEvent) =>
  e.target instanceof HTMLElement && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)

// ---------- Opción múltiple ----------

type ChoiceProps = {
  q: ChoiceQuestion
  /** true: feedback inmediato (práctica). false: sin pistas hasta el final (examen). */
  reveal: boolean
  isLast: boolean
  onCheck: (r: CardResult) => void
  /** `known`: lo que ha marcado la persona (Mal / Bien). Sin él, vale la corrección automática. */
  onNext: (known?: boolean) => void
}

export const ChoiceCard = ({ q, reveal, isLast, onCheck, onNext }: ChoiceProps) => {
  const promptId = useId()
  const order = useMemo(() => shuffle(q.options.map((_, i) => i)), [q])
  const multi = q.correct.length > 1
  const [selected, setSelected] = useState<number[]>([])
  const [checked, setChecked] = useState(false)

  const check = (picked: number[]) => {
    const ok = picked.length === q.correct.length && picked.every((i) => q.correct.includes(i))
    onCheck({ ok, given: picked.map((i) => q.options[i]).join(' / ') })
    if (reveal) setChecked(true)
    else onNext()
  }

  const choose = (i: number) => {
    if (checked) return
    if (!multi && reveal) {
      setSelected([i])
      check([i])
    } else if (multi) {
      setSelected((s) => (s.includes(i) ? s.filter((x) => x !== i) : [...s, i]))
    } else {
      setSelected([i])
    }
  }

  const allRight = selected.length === q.correct.length && q.correct.every((i) => selected.includes(i))
  const needsButton = checked || multi || !reveal
  const action = () => (checked ? onNext() : selected.length && check(selected))

  // Atajos de escritorio: 1-4 para elegir y Enter para continuar.
  const latest = useRef({ choose, action, checked })
  latest.current = { choose, action, checked }
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isTyping(e) || e.metaKey || e.ctrlKey || e.altKey) return
      const n = Number(e.key)
      if (n >= 1 && n <= order.length) latest.current.choose(order[n - 1])
      else if (e.key === 'Enter' && !(e.target instanceof HTMLButtonElement)) latest.current.action()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [order])

  const finishLabel = isLast ? 'Terminar' : 'Siguiente'

  return (
    <section aria-labelledby={promptId}>
      <h2 id={promptId} className="text-2xl leading-snug">
        {q.prompt}
      </h2>
      {multi && <p className="mt-1 text-sm text-ink-soft">Hay más de una respuesta correcta.</p>}

      <div role="group" aria-labelledby={promptId} className="mt-4 flex flex-col gap-3">
        {order.map((optionIndex, position) => {
          const isRightOption = q.correct.includes(optionIndex)
          const isPicked = selected.includes(optionIndex)
          const state = !checked ? (isPicked ? 'picked' : 'idle') : isRightOption ? 'right' : isPicked ? 'wrong' : 'idle'
          return (
            <button
              key={optionIndex}
              type="button"
              disabled={checked}
              aria-pressed={isPicked}
              onClick={() => choose(optionIndex)}
              className={`flex min-h-14 w-full items-center gap-3 rounded-2xl border-2 px-4 py-3 text-left text-lg disabled:opacity-100 ${
                state === 'picked'
                  ? 'border-ink bg-mark-yellow/40'
                  : state === 'right'
                    ? 'border-ok bg-paper-2'
                    : state === 'wrong'
                      ? 'border-bad bg-paper-2'
                      : 'border-rule bg-paper'
              }`}
            >
              <span className="grid size-7 shrink-0 place-items-center rounded-md border border-rule bg-paper-2 text-sm font-semibold text-ink-soft">
                {position + 1}
              </span>
              <span
                className={`flex-1 ${state === 'right' ? 'font-semibold text-ok' : ''} ${state === 'wrong' ? 'text-bad line-through decoration-2' : ''}`}
              >
                {state === 'right' ? (
                  <span className="mark" style={MARK_GREEN}>
                    {q.options[optionIndex]}
                  </span>
                ) : (
                  q.options[optionIndex]
                )}
              </span>
              {state === 'right' && <Check className="size-5 shrink-0 text-ok" aria-label="Correcta" />}
              {state === 'wrong' && <X className="size-5 shrink-0 text-bad" aria-label="Tu respuesta, incorrecta" />}
            </button>
          )
        })}
      </div>

      <div aria-live="polite">
        {checked && (
          <Feedback ok={allRight}>
            {!allRight && <p className="hand mt-1 text-ok">{q.correct.map((i) => q.options[i]).join(' / ')}</p>}
            {q.explain && <p className="mt-2 text-ink-soft">{q.explain}</p>}
          </Feedback>
        )}
      </div>

      {needsButton && (
        <ActionBar>
          {checked ? (
            <GradeButtons suggested={allRight} onGrade={onNext} />
          ) : (
            <button type="button" className="btn btn-primary w-full" disabled={selected.length === 0} onClick={action}>
              {reveal ? 'Comprobar' : finishLabel}
            </button>
          )}
        </ActionBar>
      )}
    </section>
  )
}

// ---------- Respuesta escrita (rephrasing) ----------

const KIND_LABEL: Record<RephrasingItem['kind'], string> = {
  keyword: 'Palabra clave',
  register: 'Registro formal',
  combine: 'Combinar frases',
}

const KIND_HINT: Record<RephrasingItem['kind'], string> = {
  keyword: 'Completa la segunda frase para que signifique lo mismo. Usa la palabra clave tal cual.',
  register: 'Completa la segunda frase con un registro más formal.',
  combine: 'Completa la frase uniendo las dos ideas con la palabra clave.',
}

/** La frase con hueco, con el hueco rellenado (para mostrar la solución). */
export const fillGap = (gapped: string, answer: string) => {
  const [before, after = ''] = gapped.split('___')
  return { before, after, answer }
}

type OpenProps = {
  item: RephrasingItem
  reveal: boolean
  isLast: boolean
  onCheck: (r: CardResult) => void
  onNext: (known?: boolean) => void
}

export const OpenCard = ({ item, reveal, isLast, onCheck, onNext }: OpenProps) => {
  const promptId = useId()
  const inputId = useId()
  const [value, setValue] = useState('')
  const [verdict, setVerdict] = useState<ReturnType<typeof gradeOpen> | null>(null)
  const accept = item.answer.accept
  const best = fillGap(item.gapped, accept[0])

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (verdict) return onNext()
    const v = gradeOpen(value, accept)
    onCheck({ ok: isRight(v), given: value.trim() })
    if (reveal) setVerdict(v)
    else onNext()
  }

  const ok = verdict !== null && isRight(verdict)
  // Otras formas válidas: las que no son la que has escrito (con o sin contracción, sin repetir).
  const others = accept.filter((a) => normalize(a) !== normalize(value)).slice(0, 3)

  return (
    <form onSubmit={submit} aria-labelledby={promptId}>
      <p className="chip">{KIND_LABEL[item.kind]}</p>
      <h2 id={promptId} className="mt-3 text-xl leading-snug">
        {item.original}
      </h2>
      {item.keyword && (
        <p className="mt-3">
          <span className="rounded-lg border-2 border-ink px-3 py-1 font-semibold tracking-wide">{item.keyword}</span>
        </p>
      )}
      <p className="paper-ruled mt-4 rounded-2xl border border-rule p-4 text-xl leading-8" lang="en">
        {best.before}
        {verdict ? (
          <span className={ok ? 'mark font-semibold text-[#1f2a44]' : 'text-bad line-through decoration-2'} style={ok ? MARK_GREEN : undefined}>
            {value.trim() || '…'}
          </span>
        ) : (
          <span className="mark inline-block min-w-24 text-transparent select-none" aria-hidden>
            ______
          </span>
        )}
        {best.after}
      </p>
      <p className="mt-2 text-sm text-ink-soft">{KIND_HINT[item.kind]}</p>

      <label htmlFor={inputId} className="mt-4 block text-sm font-semibold text-ink-soft">
        Lo que falta en el hueco
      </label>
      <input
        id={inputId}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        readOnly={verdict !== null}
        autoFocus
        autoCapitalize="off"
        autoCorrect="off"
        spellCheck={false}
        enterKeyHint="done"
        lang="en"
        className="mt-1 min-h-12 w-full rounded-2xl border-2 border-ink bg-paper px-4 text-base"
        placeholder="Escribe aquí en inglés"
      />

      <div aria-live="polite">
        {verdict && (
          <Feedback ok={ok}>
            {verdict === 'typo' && (
              <p className="mt-1 text-ink-soft">Casi, con una errata. Se escribe «{closestAnswer(value, accept)}».</p>
            )}
            {!ok && (
              <p className="hand mt-1 text-ok">
                {best.before}
                <strong className="underline decoration-ok">{best.answer}</strong>
                {best.after}
              </p>
            )}
            {others.length > 0 && <p className="mt-1 text-sm text-ink-soft">También valdría: {others.join(' · ')}</p>}
            {item.explain && <p className="mt-2 text-ink-soft">{item.explain}</p>}
          </Feedback>
        )}
      </div>

      <ActionBar>
        {verdict ? (
          <GradeButtons suggested={ok} onGrade={onNext} />
        ) : (
          <button type="submit" className="btn btn-primary w-full">
            {reveal ? 'Comprobar' : isLast ? 'Terminar' : 'Siguiente'}
          </button>
        )}
      </ActionBar>
    </form>
  )
}
