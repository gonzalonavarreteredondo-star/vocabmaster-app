import { useMemo } from 'react'
import { todayKey, type DayKey } from '../../lib/progress'

const DAYS = 30

/** Últimos 30 días en orden cronológico, usando la misma clave de día que el progreso. */
const lastDays = (): DayKey[] => {
  const now = new Date()
  return Array.from({ length: DAYS }, (_, i) => {
    const d = new Date(now)
    d.setDate(now.getDate() - (DAYS - 1 - i))
    return todayKey(d)
  })
}

export const XpChart = ({ xpByDay }: { xpByDay: Record<DayKey, number> }) => {
  const days = useMemo(lastDays, [])
  const values = days.map((d) => xpByDay[d] ?? 0)
  const max = Math.max(...values, 10)
  const total = values.reduce((a, b) => a + b, 0)
  const W = 300
  const H = 100
  const slot = W / DAYS
  const bar = slot - 3

  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H + 14}`} className="w-full" role="img" aria-label={`XP de los últimos 30 días: ${total} en total, máximo ${max} en un día`}>
        <line x1="0" x2={W} y1={H} y2={H} stroke="var(--color-rule)" strokeWidth="1" />
        {values.map((v, i) => {
          const h = v === 0 ? 2 : Math.max(4, (v / max) * (H - 6))
          const isToday = i === DAYS - 1
          return (
            <rect
              key={days[i]}
              x={i * slot + 1.5}
              y={H - h}
              width={bar}
              height={h}
              rx="2"
              fill={v === 0 ? 'var(--color-paper-3)' : isToday ? 'var(--color-mark-orange)' : 'var(--color-mark-green)'}
            >
              <title>{`${days[i]}: ${v} XP`}</title>
            </rect>
          )
        })}
        <text x="0" y={H + 11} fontSize="8" fill="var(--color-ink-faint)">hace 30 días</text>
        <text x={W} y={H + 11} fontSize="8" fill="var(--color-ink-faint)" textAnchor="end">hoy</text>
      </svg>
      <figcaption className="mt-1 text-sm text-ink-soft">
        {total === 0 ? 'Aún no hay XP en estos 30 días. ¡Hoy es buen día para empezar!' : `${total} XP en 30 días. El mejor día: ${max} XP.`}
      </figcaption>
    </figure>
  )
}
