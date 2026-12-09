import { ArrowRight, BookOpenText, Cloud, Flame, NotebookPen, RotateCcw, Sparkles, Target } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate } from 'react-router'
import { useAuth } from '../../app/auth'
import { useProgress } from '../../app/progress'
import { useSettings } from '../../app/settings'
import { DAILY_GOAL_XP, LEVELS } from '../../config'
import { todayKey } from '../../lib/progress'
import { isLearned } from '../../lib/srs'
import { loadIndex, loadUpTo, type WordIndex } from '../../lib/words'
import type { Word } from '../../types'
import { countIntroducedToday, readIntroducedIds } from '../study/newToday'
import { ONBOARDED_KEY } from '../onboarding/placement'
import { countPending, DEFAULT_SESSION_SIZE } from '../study/session'
import { WeekCalendar } from './WeekCalendar'

type Bank = { status: 'loading' } | { status: 'error' } | { status: 'ready'; words: Word[]; index: WordIndex | null }

const useBank = (level: (typeof LEVELS)[number]): Bank => {
  const [bank, setBank] = useState<Bank>({ status: 'loading' })
  useEffect(() => {
    let cancelled = false
    setBank({ status: 'loading' })
    Promise.all([loadUpTo(level), loadIndex().catch(() => null)]).then(
      ([words, index]) => !cancelled && setBank({ status: 'ready', words, index }),
      () => !cancelled && setBank({ status: 'error' }),
    )
    return () => {
      cancelled = true
    }
  }, [level])
  return bank
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

export const HomePage = () => {
  const { session, profile, userId, loading } = useAuth()
  const { progress, todayXp, streak } = useProgress()
  const { settings, update } = useSettings()
  const bank = useBank(settings.level)

  const name = profile?.display_name?.trim() || null
  const goalPct = Math.min(100, Math.round((todayXp / DAILY_GOAL_XP) * 100))

  // O(n) sobre el banco, y solo cuando cambian las tarjetas o los ajustes: no en cada render.
  const counts = useMemo(() => {
    if (bank.status !== 'ready') return null
    const introduced = countIntroducedToday(progress.cards, readIntroducedIds(userId), todayKey())
    return countPending(bank.words, progress.cards, settings.newPerDay, introduced, Date.now())
  }, [bank, progress.cards, settings.newPerDay, userId])

  const learned = useMemo(() => Object.values(progress.cards).filter(isLearned).length, [progress.cards])
  const studying = Object.keys(progress.cards).length
  const mistakeCount = Object.keys(progress.mistakes).length
  const topics = bank.status === 'ready' ? (bank.index?.topics.filter((t) => t.count > 0) ?? []) : []
  const pending = counts ? counts.due + counts.newAvailable : 0

  // Un invitado que entra por primera vez empieza por la bienvenida (nivel y temas).
  if (!loading && !session && !localStorage.getItem(ONBOARDED_KEY)) return <Navigate to="/bienvenida" replace />

  return (
    <div className="flex flex-col gap-6 px-4 py-6 md:px-8">
      <header className="flex flex-col gap-3">
        <div>
          <h1 className="text-3xl md:text-4xl">{name ? `Hola, ${name}` : 'Hola, invitado'}</h1>
          <p className="hand text-ink-soft">{streak > 0 ? 'Sigue así, no rompas la racha' : 'Hoy es un buen día para empezar'}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span className="chip" title="Días seguidos estudiando">
            <Flame className={`size-4 ${streak ? 'fill-mark-orange text-mark-orange' : 'text-ink-faint'}`} aria-hidden />
            {plural(streak, 'día', 'días')} de racha
          </span>
          <div className="flex min-w-48 flex-1 items-center gap-2">
            <Target className="size-4 shrink-0 text-ink-soft" aria-hidden />
            <div
              role="progressbar"
              aria-label="Meta diaria"
              aria-valuemin={0}
              aria-valuemax={DAILY_GOAL_XP}
              aria-valuenow={Math.min(todayXp, DAILY_GOAL_XP)}
              className="h-3 flex-1 overflow-hidden rounded-full bg-paper-3"
            >
              <div className="h-full rounded-full bg-mark-green transition-[width] duration-300" style={{ width: `${goalPct}%` }} />
            </div>
            <span className="text-sm font-semibold tabular-nums">
              {todayXp}/{DAILY_GOAL_XP} XP
            </span>
          </div>
        </div>
      </header>

      {session && profile && !profile.onboarding_completed && (
        <Link to="/bienvenida" className="card flex items-center gap-3 border-mark-orange bg-paper-2 p-4 font-semibold">
          <Sparkles className="size-5 shrink-0" aria-hidden />
          <span className="flex-1">Termina de preparar tu cuaderno (2 minutos)</span>
          <ArrowRight className="size-5" aria-hidden />
        </Link>
      )}

      {/* Lo primero que se ve en el móvil */}
      <section aria-labelledby="today-title" className="card paper-ruled flex flex-col gap-4 p-6 md:p-8">
        <h2 id="today-title" className="text-2xl">
          Repaso de hoy
        </h2>
        {bank.status === 'loading' && <p className="hand text-ink-faint">preparando tus palabras…</p>}
        {bank.status === 'error' && (
          <p className="text-ink-soft">No hemos podido cargar las palabras. Revisa tu conexión y recarga la página.</p>
        )}
        {counts && pending > 0 && (
          <>
            <p className="flex items-baseline gap-3">
              <span className="font-display text-6xl font-semibold leading-none">{pending}</span>
              <span className="text-lg text-ink-soft">{pending === 1 ? 'palabra' : 'palabras'}</span>
            </p>
            <p className="text-ink-soft">
              <span className="mark">{plural(counts.due, 'pendiente', 'pendientes')}</span> de repaso ·{' '}
              {plural(counts.newAvailable, 'nueva', 'nuevas')} para hoy
              {pending > DEFAULT_SESSION_SIZE && ` · en rondas de ${DEFAULT_SESSION_SIZE}`}
            </p>
            <Link to="/aprender" className="btn btn-primary min-h-14 w-full text-lg md:w-auto md:self-start">
              Empezar <ArrowRight className="size-5" aria-hidden />
            </Link>
          </>
        )}
        {counts && pending === 0 && (
          <>
            <p className="font-display text-2xl">No tienes nada pendiente hoy 🎉</p>
            <p className="text-ink-soft">
              {counts.unseen > 0
                ? 'Si te sobran ganas, puedes aprender palabras nuevas por tu cuenta.'
                : 'Has visto todas las palabras de tu nivel. Sube de nivel para encontrar más.'}
            </p>
            {counts.unseen > 0 && (
              <Link to="/aprender?source=new" className="btn btn-mark min-h-14 w-full text-lg md:w-auto md:self-start">
                <Sparkles className="size-5" aria-hidden /> Aprender palabras nuevas
              </Link>
            )}
          </>
        )}
      </section>

      {mistakeCount > 0 && (
        <Link to="/aprender?source=mistakes" className="card flex items-center gap-3 p-4">
          <RotateCcw className="size-6 shrink-0 text-bad" aria-hidden />
          <span className="flex-1">
            <span className="block font-semibold">Repasar fallos</span>
            <span className="text-sm text-ink-soft">{plural(mistakeCount, 'palabra que has fallado', 'palabras que has fallado')}</span>
          </span>
          <ArrowRight className="size-5" aria-hidden />
        </Link>
      )}

      {topics.length > 0 && (
        <section aria-labelledby="topics-title" className="flex flex-col gap-3">
          <h2 id="topics-title" className="text-xl">
            Estudiar por temas
          </h2>
          <ul className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 md:-mx-8 md:px-8">
            {topics.map((t) => (
              <li key={t.id} className="snap-start">
                <Link
                  to={`/aprender?source=topic&topic=${encodeURIComponent(t.id)}`}
                  className="card flex min-h-28 w-36 flex-col justify-between p-4"
                >
                  <span className="text-3xl" aria-hidden>
                    {t.emoji}
                  </span>
                  <span>
                    <span className="block font-semibold">{t.es}</span>
                    <span className="text-sm text-ink-soft">{plural(t.count, 'palabra', 'palabras')}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="summary-title" className="flex flex-col gap-4">
        <h2 id="summary-title" className="text-xl">
          Tu resumen
        </h2>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="card flex flex-col gap-4 p-5">
            <div className="grid grid-cols-2 gap-3 text-center">
              <p>
                <span className="block font-display text-4xl font-semibold">{learned}</span>
                <span className="text-sm text-ink-soft">{learned === 1 ? 'palabra aprendida' : 'palabras aprendidas'}</span>
              </p>
              <p>
                <span className="block font-display text-4xl font-semibold">{studying}</span>
                <span className="text-sm text-ink-soft">en estudio</span>
              </p>
            </div>
            <div>
              <p id="level-label" className="mb-2 text-sm font-semibold text-ink-soft">
                Tu nivel
              </p>
              <div role="group" aria-labelledby="level-label" className="grid grid-cols-6 gap-2">
                {LEVELS.map((l) => (
                  <button
                    key={l}
                    type="button"
                    aria-pressed={settings.level === l}
                    onClick={() => update({ level: l })}
                    className={`min-h-12 rounded-xl border-2 font-semibold ${
                      settings.level === l ? 'border-ink bg-mark-yellow text-[#1f2a44]' : 'border-rule bg-paper hover:bg-paper-2'
                    }`}
                  >
                    {l}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="card p-5">
            <p className="mb-3 text-sm font-semibold text-ink-soft">XP de los últimos 7 días</p>
            <WeekCalendar xpByDay={progress.xpByDay} />
          </div>
        </div>
      </section>

      <section aria-label="Más formas de practicar" className="grid gap-3 sm:grid-cols-2">
        <Link to="/practica" className="card flex items-center gap-3 p-4">
          <NotebookPen className="size-6 shrink-0" aria-hidden />
          <span className="flex-1">
            <span className="block font-semibold">Práctica</span>
            <span className="text-sm text-ink-soft">Gramática, escucha, lectura… para reforzar lo que estudias</span>
          </span>
          <ArrowRight className="size-5" aria-hidden />
        </Link>
        <Link to="/palabras" className="card flex items-center gap-3 p-4">
          <BookOpenText className="size-6 shrink-0" aria-hidden />
          <span className="flex-1">
            <span className="block font-semibold">Palabras</span>
            <span className="text-sm text-ink-soft">Busca y consulta todo el vocabulario</span>
          </span>
          <ArrowRight className="size-5" aria-hidden />
        </Link>
      </section>

      {!session && (
        <Link to="/entrar" className="flex items-center gap-3 rounded-2xl border border-dashed border-rule p-4 text-ink-soft">
          <Cloud className="size-5 shrink-0" aria-hidden />
          <span className="flex-1 text-sm">Crea tu cuenta para guardar tu progreso en la nube</span>
          <ArrowRight className="size-4" aria-hidden />
        </Link>
      )}
    </div>
  )
}
