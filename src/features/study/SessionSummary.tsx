import { Home, RotateCw, Target, Trophy, Zap } from 'lucide-react'
import { useEffect } from 'react'
import { Link } from 'react-router'
import { sfx } from '../../lib/sfx'
import type { Word } from '../../types'
import { SpeakButton } from './SpeakButton'

export type Stats = { answered: number; correct: number; xp: number; failedIds: string[] }

type Props = { stats: Stats; review: Word[]; sound: boolean; onAnother: () => void }

const COLORS = ['#ffe45c', '#9be7a4', '#ff9eb5', '#9cccff', '#ffbf7a']

export const SessionSummary = ({ stats, review, sound, onAnother }: Props) => {
  const accuracy = stats.answered ? stats.correct / stats.answered : 0
  const good = stats.answered >= 3 && accuracy >= 0.8

  useEffect(() => {
    if (sound) {
      try {
        sfx.done()
      } catch {
        // Sin audio disponible: no pasa nada.
      }
    }
    if (!good || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let cancelled = false
    void import('canvas-confetti').then((m) => {
      if (!cancelled) void m.default({ particleCount: 80, spread: 70, startVelocity: 28, origin: { y: 0.65 }, colors: COLORS, disableForReducedMotion: true })
    })
    return () => {
      cancelled = true
    }
  }, [good, sound])

  const tile = 'card flex flex-col items-center gap-1 p-4 text-center'
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-xl flex-col gap-6 px-4 py-10 pt-[max(2.5rem,env(safe-area-inset-top))]">
      <header className="text-center">
        <h1 className="text-4xl">¡Ronda terminada!</h1>
        <p className="hand mt-1 text-ink-soft">
          {good
            ? 'Qué buena ronda'
            : stats.answered
              ? 'Cada fallo es una palabra que ya conoces un poco más'
              : 'Nada que repasar por ahora'}
        </p>
      </header>

      <div className="grid grid-cols-3 gap-3" role="group" aria-label="Resumen de la ronda">
        <div className={tile}>
          <Target className="size-5 text-ink-soft" aria-hidden />
          <p className="font-display text-3xl font-semibold">
            {stats.correct}/{stats.answered}
          </p>
          <p className="text-sm text-ink-soft">aciertos</p>
        </div>
        <div className={tile}>
          <Zap className="size-5 text-ink-soft" aria-hidden />
          <p className="font-display text-3xl font-semibold">+{stats.xp}</p>
          <p className="text-sm text-ink-soft">XP</p>
        </div>
        <div className={tile}>
          <Trophy className="size-5 text-ink-soft" aria-hidden />
          <p className="font-display text-3xl font-semibold">{review.length}</p>
          <p className="text-sm text-ink-soft">por repasar</p>
        </div>
      </div>

      {review.length > 0 && (
        <section className="card paper-ruled p-5" aria-labelledby="review-title">
          <h2 id="review-title" className="mb-2 text-xl">
            Para repasar
          </h2>
          <ul className="flex flex-col gap-1">
            {review.map((w) => (
              <li key={w.id} className="flex items-center gap-3">
                <p className="min-w-0 flex-1">
                  <span className="font-semibold" lang="en">{w.en}</span>
                  <span className="text-ink-soft"> · {w.es[0]}</span>
                </p>
                <SpeakButton text={w.en} />
              </li>
            ))}
          </ul>
          <p className="hand mt-2 text-ink-soft">Volverán pronto, justo antes de que se te olviden.</p>
        </section>
      )}

      <div className="mt-auto flex flex-col gap-3 pb-[env(safe-area-inset-bottom)] sm:flex-row">
        <button type="button" className="btn btn-primary w-full flex-1" onClick={onAnother}>
          <RotateCw className="size-5" aria-hidden /> Otra ronda
        </button>
        <Link to="/" className="btn w-full flex-1">
          <Home className="size-5" aria-hidden /> Volver al inicio
        </Link>
      </div>
    </main>
  )
}
