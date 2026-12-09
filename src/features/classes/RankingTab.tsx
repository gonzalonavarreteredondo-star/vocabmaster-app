import { Trophy } from 'lucide-react'
import { useMemo, useState } from 'react'
import type { LeaderRow } from './classesApi'
import { ErrorNote, LoadingNote } from './Notices'
import { useLeaderboard } from './useClassRoom'

type SortBy = 'week_xp' | 'xp'

const SORTS: { id: SortBy; label: string }[] = [
  { id: 'week_xp', label: 'Últimos 7 días' },
  { id: 'xp', label: 'Total' },
]

const sortRows = (rows: LeaderRow[], by: SortBy): LeaderRow[] => {
  const other: SortBy = by === 'week_xp' ? 'xp' : 'week_xp'
  return [...rows].sort((a, b) => b[by] - a[by] || b[other] - a[other])
}

export const RankingTab = ({ classId, userId }: { classId: string; userId: string }) => {
  const { rows, loading, error } = useLeaderboard(classId)
  const [by, setBy] = useState<SortBy>('week_xp')
  const sorted = useMemo(() => sortRows(rows, by), [rows, by])

  if (loading) return <LoadingNote />
  if (error) return <ErrorNote message={error} />

  return (
    <section aria-labelledby="ranking-title" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="ranking-title" className="flex items-center gap-2 text-xl">
          <Trophy className="size-5" aria-hidden="true" /> Ranking de la clase
        </h2>
        <div role="group" aria-label="Ordenar por" className="flex gap-2">
          {SORTS.map((s) => (
            <button
              key={s.id}
              type="button"
              aria-pressed={by === s.id}
              onClick={() => setBy(s.id)}
              className={`chip min-h-11 px-4 ${by === s.id ? 'border-ink bg-mark-yellow text-[#1f2a44]' : ''}`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {sorted.length === 0 ? (
        <p className="card p-6 text-center text-ink-soft">Todavía no hay nadie en el ranking.</p>
      ) : (
        <ol className="card divide-y divide-rule overflow-hidden">
          {sorted.map((r, i) => {
            const mine = r.user_id === userId
            return (
              <li
                key={r.user_id}
                aria-current={mine ? 'true' : undefined}
                className={`flex min-h-16 items-center gap-3 px-4 py-3 ${mine ? 'bg-mark-yellow text-[#1f2a44]' : ''}`}
              >
                <span className="w-8 shrink-0 text-center font-display text-xl font-bold tabular-nums">{i + 1}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">
                    {r.display_name}
                    {mine && <span className="hand ml-2 text-lg">(tú)</span>}
                  </span>
                  <span className={`block text-sm ${mine ? 'text-[#1f2a44]' : 'text-ink-soft'}`}>
                    {r.xp.toLocaleString('es-ES')} XP en total
                  </span>
                </span>
                <span className="text-right">
                  <span className="block font-display text-xl font-bold tabular-nums">
                    {r.week_xp.toLocaleString('es-ES')}
                  </span>
                  <span className={`block text-xs ${mine ? 'text-[#1f2a44]' : 'text-ink-soft'}`}>esta semana</span>
                </span>
              </li>
            )
          })}
        </ol>
      )}
      <p className="text-sm text-ink-faint">La semana cuenta los últimos 7 días de XP.</p>
    </section>
  )
}
