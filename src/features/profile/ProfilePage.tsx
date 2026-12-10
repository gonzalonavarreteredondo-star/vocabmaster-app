import { Download, Flame, GraduationCap, Trophy, Zap } from 'lucide-react'
import { useMemo, type ReactNode } from 'react'
import { Link } from 'react-router'
import { useAuth } from '../../app/auth'
import { useProgress } from '../../app/progress'
import { isLearned } from '../../lib/srs'
import { AccountCard } from './AccountCard'
import { AdminAccess } from './AdminAccess'
import { SettingsCard } from './SettingsCard'
import { XpChart } from './XpChart'

const Stat = ({ icon, value, label, color }: { icon: ReactNode; value: number; label: string; color: string }) => (
  <div className="card p-4">
    <span className={`grid size-9 place-items-center rounded-full text-[#1f2a44] ${color}`} aria-hidden>{icon}</span>
    <p className="mt-2 font-display text-3xl font-black tabular-nums">{value.toLocaleString('es-ES')}</p>
    <p className="text-sm text-ink-soft">{label}</p>
  </div>
)

export const ProfilePage = () => {
  const { progress, streak } = useProgress()
  const { profile } = useAuth()
  const learned = useMemo(() => Object.values(progress.cards).filter(isLearned).length, [progress.cards])

  const exportProgress = () => {
    const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), progress }, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `spiki-progreso-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const name = profile?.display_name ?? ''

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <h1 className="text-4xl font-black">
        <span className="mark">{name ? `Hola, ${name}` : 'Tu perfil'}</span>
      </h1>

      <AccountCard />

      <section aria-labelledby="stats-t">
        <h2 id="stats-t" className="mb-3 text-xl font-bold">Tus números</h2>
        <div className="grid grid-cols-2 gap-3">
          <Stat icon={<Zap className="size-5" />} value={progress.totalXp} label="XP en total" color="bg-mark-yellow" />
          <Stat icon={<GraduationCap className="size-5" />} value={learned} label="palabras aprendidas" color="bg-mark-green" />
          <Stat icon={<Flame className="size-5" />} value={streak} label="días de racha" color="bg-mark-orange" />
          <Stat icon={<Trophy className="size-5" />} value={Math.max(progress.streak.best, streak)} label="mejor racha" color="bg-mark-pink" />
        </div>
        <div className="card mt-3 p-4">
          <h3 className="mb-2 font-bold">XP de los últimos 30 días</h3>
          <XpChart xpByDay={progress.xpByDay} />
        </div>
      </section>

      <SettingsCard />

      <section className="card p-5" aria-labelledby="exp-t">
        <h2 id="exp-t" className="text-xl font-bold">Tus datos</h2>
        <p className="mt-1 text-ink-soft">Descarga una copia de tu progreso en un archivo JSON.</p>
        <button type="button" className="btn mt-3 w-full" onClick={exportProgress}>
          <Download className="size-5" aria-hidden /> Exportar mi progreso
        </button>
      </section>

      <AdminAccess />

      <p className="pb-2 text-center text-sm text-ink-faint">
        <Link to="/palabras#creditos" className="inline-flex min-h-11 items-center underline">Créditos del banco de palabras</Link>
      </p>
    </div>
  )
}
