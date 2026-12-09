import { ArrowLeft } from 'lucide-react'
import type { CSSProperties, ReactNode } from 'react'
import { Link } from 'react-router'
import type { Level } from '../../types'

export const markStyle = (color: string): CSSProperties => ({ '--mark': `var(--color-${color})` }) as CSSProperties

export const MARK_GREEN = markStyle('mark-green')
export const MARK_YELLOW = markStyle('mark-yellow')

const LEVEL_COLOR: Record<Level, string> = {
  A1: 'mark-green',
  A2: 'mark-green',
  B1: 'mark-blue',
  B2: 'mark-blue',
  C1: 'mark-orange',
  C2: 'mark-pink',
}

export const LevelChip = ({ level }: { level: Level }) => (
  <span className="chip" style={{ background: `var(--color-${LEVEL_COLOR[level]})`, color: '#1f2a44' }}>
    {level}
  </span>
)

export const PageHeader = ({
  title,
  back = '/practica',
  backLabel = 'Práctica',
  children,
}: {
  title: string
  back?: string
  backLabel?: string
  children?: ReactNode
}) => (
  <header className="mb-5">
    <Link to={back} className="btn btn-ghost -ml-3 min-h-12 px-3 text-ink-soft">
      <ArrowLeft className="size-5" aria-hidden /> {backLabel}
    </Link>
    <h1 className="mt-1 text-3xl leading-tight">{title}</h1>
    {children && <div className="mt-2 text-ink-soft">{children}</div>}
  </header>
)

export const ProgressBar = ({ value, max, label }: { value: number; max: number; label: string }) => (
  <div
    role="progressbar"
    aria-label={label}
    aria-valuemin={0}
    aria-valuemax={max}
    aria-valuenow={value}
    className="h-2.5 overflow-hidden rounded-full bg-paper-3"
  >
    <div className="h-full bg-mark-green transition-[width] duration-300" style={{ width: `${(value / max) * 100}%` }} />
  </div>
)

export const EmptyNote = ({ children }: { children: ReactNode }) => (
  <div className="card p-6 text-center text-ink-soft">{children}</div>
)

export const Page = ({ children }: { children: ReactNode }) => (
  <div className="mx-auto w-full max-w-2xl">{children}</div>
)
