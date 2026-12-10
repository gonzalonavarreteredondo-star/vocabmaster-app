import { BookOpenText, CircleX, Flame, House, NotebookPen, UserRound, UsersRound } from 'lucide-react'
import { Link, NavLink, Outlet } from 'react-router'
import { Logo } from '../components/Logo'
import { DAILY_GOAL_XP } from '../config'
import { useMistakeIds } from '../features/practice/storage'
import { failedWordIds } from '../lib/progress'
import { useProgress } from './progress'

const NAV = [
  { to: '/', label: 'Inicio', icon: House, end: true },
  { to: '/palabras', label: 'Palabras', icon: BookOpenText },
  { to: '/practica', label: 'Práctica', icon: NotebookPen },
  { to: '/clases', label: 'Clases', icon: UsersRound },
  { to: '/perfil', label: 'Perfil', icon: UserRound },
] as const

const StatusPills = () => {
  const { progress, streak, todayXp } = useProgress()
  const failed = failedWordIds(progress).length + useMistakeIds().length
  const pct = Math.min(100, Math.round((todayXp / DAILY_GOAL_XP) * 100))
  return (
    <div className="flex items-center gap-2 text-sm font-semibold">
      <span className="chip" title="Días seguidos estudiando">
        <Flame className={`size-4 ${streak ? 'text-mark-orange fill-mark-orange' : 'text-ink-faint'}`} />
        {streak}
      </span>
      <Link to="/falladas" className="chip min-h-11" aria-label={`Falladas: ${failed}`} title="Falladas">
        <CircleX className={`size-4 ${failed ? 'text-bad' : 'text-ink-faint'}`} aria-hidden />
        {failed}
      </Link>
      <span className="chip" title={`${todayXp} de ${DAILY_GOAL_XP} XP hoy`}>
        <span className="relative h-2 w-12 overflow-hidden rounded-full bg-paper-3">
          <span className="absolute inset-y-0 left-0 bg-mark-green" style={{ width: `${pct}%` }} />
        </span>
        {todayXp} XP
      </span>
    </div>
  )
}

export const AppShell = () => (
  <div className="mx-auto flex min-h-dvh max-w-6xl">
    {/* Escritorio: barra lateral */}
    <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col gap-1 border-r border-rule p-5 md:flex">
      <div className="mb-6">
        <Logo />
      </div>
      {NAV.map(({ to, label, icon: Icon, ...rest }) => (
        <NavLink
          key={to}
          to={to}
          end={'end' in rest}
          className={({ isActive }) =>
            `flex min-h-12 items-center gap-3 rounded-2xl px-4 font-semibold transition-colors ${
              isActive ? 'bg-mark-yellow text-[#1f2a44]' : 'text-ink-soft hover:bg-paper-2'
            }`
          }
        >
          <Icon className="size-5" /> {label}
        </NavLink>
      ))}
    </aside>

    <div className="flex min-w-0 flex-1 flex-col">
      <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-rule bg-paper/90 px-4 py-3 backdrop-blur pt-[max(0.75rem,env(safe-area-inset-top))] md:px-8">
        <span className="md:hidden">
          <Logo size="sm" />
        </span>
        <span className="hidden md:block" />
        <StatusPills />
      </header>

      <main className="flex-1 px-4 pb-28 pt-5 md:px-8 md:pb-10">
        <Outlet />
      </main>
    </div>

    {/* Móvil: barra inferior, botones grandes y zona segura del iPhone */}
    <nav
      aria-label="Principal"
      className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-rule bg-paper/95 backdrop-blur pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      {NAV.map(({ to, label, icon: Icon, ...rest }) => (
        <NavLink
          key={to}
          to={to}
          end={'end' in rest}
          className={({ isActive }) =>
            `flex min-h-16 flex-col items-center justify-center gap-0.5 text-[0.72rem] font-semibold ${
              isActive ? 'text-ink' : 'text-ink-faint'
            }`
          }
        >
          {({ isActive }) => (
            <>
              <span className={`rounded-full px-4 py-1 transition-colors ${isActive ? 'bg-mark-yellow text-[#1f2a44]' : ''}`}>
                <Icon className="size-5" />
              </span>
              {label}
            </>
          )}
        </NavLink>
      ))}
    </nav>
  </div>
)
