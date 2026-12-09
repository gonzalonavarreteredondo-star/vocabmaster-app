import { Check } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useSettings } from '../../app/settings'
import { speak } from '../../lib/speech'
import type { MatchPair } from './questions'
import { mulberry32, hashString, shuffle } from './rng'

type Props = {
  seed: string
  pairs: MatchPair[]
  /** Se llama una vez al juntar todas las parejas, con los fallos de cada palabra. */
  onDone: (mistakesByWord: Record<string, number>) => void
  done: boolean
}

/** Mini-ronda: une cada palabra inglesa con su traducción. Toca una de cada columna. */
export const MatchRound = ({ seed, pairs, onDone, done }: Props) => {
  const { settings } = useSettings()
  const rights = useMemo(() => shuffle(pairs, mulberry32(hashString(seed))), [pairs, seed])
  const [left, setLeft] = useState<string | null>(null)
  const [right, setRight] = useState<string | null>(null)
  const [matched, setMatched] = useState<string[]>([])
  const [mistakes, setMistakes] = useState<Record<string, number>>({})
  const [shake, setShake] = useState<string | null>(null)

  const attempt = (l: string, r: string) => {
    if (l === r) {
      const next = [...matched, l]
      setMatched(next)
      if (next.length === pairs.length) onDone(mistakes)
    } else {
      setMistakes((m) => ({ ...m, [l]: (m[l] ?? 0) + 1 }))
      setShake(`${l}|${r}`)
      setTimeout(() => setShake(null), 600)
    }
    setLeft(null)
    setRight(null)
  }

  const pickLeft = (p: MatchPair) => {
    if (matched.includes(p.wordId) || done) return
    speak(p.en, settings.accent, settings.speechRate)
    if (right) attempt(p.wordId, right)
    else setLeft(p.wordId)
  }
  const pickRight = (p: MatchPair) => {
    if (matched.includes(p.wordId) || done) return
    if (left) attempt(left, p.wordId)
    else setRight(p.wordId)
  }

  const tile = (id: string, selected: boolean, wrong: boolean) =>
    `flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl border-2 px-3 py-2 text-center text-base font-semibold transition-colors ${
      matched.includes(id)
        ? 'border-ok bg-mark-green/40 text-ok'
        : wrong
          ? 'border-bad bg-paper-2 text-bad'
          : selected
            ? 'border-ink bg-mark-yellow/50'
            : 'border-rule bg-paper hover:bg-paper-2'
    }`

  return (
    <section aria-labelledby="q-title" className="flex flex-col gap-4">
      <div className="text-center">
        <h2 id="q-title" className="text-2xl">
          Une cada palabra con su traducción
        </h2>
        <p className="hand text-ink-soft">
          {matched.length} de {pairs.length}
        </p>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <ul className="flex flex-col gap-3" aria-label="Palabras en inglés">
          {pairs.map((p) => (
            <li key={p.wordId}>
              <button
                type="button"
                lang="en"
                aria-pressed={left === p.wordId}
                aria-disabled={matched.includes(p.wordId)}
                onClick={() => pickLeft(p)}
                className={tile(p.wordId, left === p.wordId, shake?.startsWith(`${p.wordId}|`) ?? false)}
              >
                {matched.includes(p.wordId) && <Check className="size-4 shrink-0" aria-hidden />}
                {p.en}
              </button>
            </li>
          ))}
        </ul>
        <ul className="flex flex-col gap-3" aria-label="Traducciones">
          {rights.map((p) => (
            <li key={p.wordId}>
              <button
                type="button"
                lang="es"
                aria-pressed={right === p.wordId}
                aria-disabled={matched.includes(p.wordId)}
                onClick={() => pickRight(p)}
                className={tile(p.wordId, right === p.wordId, shake?.endsWith(`|${p.wordId}`) ?? false)}
              >
                {matched.includes(p.wordId) && <Check className="size-4 shrink-0" aria-hidden />}
                {p.es}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
