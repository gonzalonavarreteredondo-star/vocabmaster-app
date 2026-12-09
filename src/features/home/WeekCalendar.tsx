import { DAILY_GOAL_XP } from '../../config'
import { todayKey } from '../../lib/progress'

type Props = { xpByDay: Record<string, number> }

const DAY_MS = 86_400_000

/** Últimos 7 días (el último es hoy) con los XP de cada uno. */
export const lastSevenDays = (xpByDay: Record<string, number>, now = Date.now()) =>
  Array.from({ length: 7 }, (_, i) => {
    const date = new Date(now - (6 - i) * DAY_MS)
    const key = todayKey(date)
    return {
      key,
      xp: xpByDay[key] ?? 0,
      narrow: date.toLocaleDateString('es-ES', { weekday: 'narrow' }),
      long: date.toLocaleDateString('es-ES', { weekday: 'long' }),
      isToday: i === 6,
    }
  })

export const WeekCalendar = ({ xpByDay }: Props) => {
  const days = lastSevenDays(xpByDay)
  return (
    <ol className="grid grid-cols-7 gap-2" aria-label="XP de los últimos 7 días">
      {days.map((d) => {
        const pct = Math.min(1, d.xp / DAILY_GOAL_XP)
        const reached = d.xp >= DAILY_GOAL_XP
        return (
          <li
            key={d.key}
            className="flex flex-col items-center gap-1"
            aria-label={`${d.isToday ? 'Hoy' : d.long}: ${d.xp} XP${reached ? ', meta cumplida' : ''}`}
          >
            <div className="flex h-16 w-full items-end overflow-hidden rounded-lg bg-paper-2" aria-hidden>
              <div
                className={`w-full rounded-lg ${reached ? 'bg-mark-green' : d.xp > 0 ? 'bg-mark-yellow' : 'bg-paper-3'}`}
                style={{ height: `${Math.max(8, Math.round(pct * 100))}%` }}
              />
            </div>
            <span aria-hidden className={`text-xs font-semibold uppercase ${d.isToday ? 'text-ink' : 'text-ink-faint'}`}>
              {d.narrow}
            </span>
            <span aria-hidden className="text-xs text-ink-soft">
              {d.xp}
            </span>
          </li>
        )
      })}
    </ol>
  )
}
