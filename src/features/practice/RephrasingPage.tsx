import { useState } from 'react'
import { useSettings } from '../../app/settings'
import { LEVELS } from '../../config'
import type { Level, RephrasingItem } from '../../types'
import { REPHRASING_BANK } from './content'
import { levelIndex, openStep, shuffle, type Step } from './logic'
import { SessionRunner } from './SessionRunner'
import { Page, PageHeader } from './ui'

const SESSION_SIZE = 10

type LevelFilter = 'all' | Level
type KindFilter = 'all' | RephrasingItem['kind']

const KINDS: { id: KindFilter; label: string }[] = [
  { id: 'all', label: 'Todos' },
  { id: 'keyword', label: 'Palabra clave' },
  { id: 'register', label: 'Registro' },
  { id: 'combine', label: 'Combinar' },
]

const Chip = ({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) => (
  <button
    type="button"
    aria-pressed={active}
    onClick={onClick}
    className={`chip min-h-11 px-4 ${active ? 'border-ink bg-mark-yellow text-[#1f2a44]' : ''}`}
  >
    {children}
  </button>
)

export const RephrasingPage = () => {
  const { settings } = useSettings()
  const [level, setLevel] = useState<LevelFilter>('all')
  const [kind, setKind] = useState<KindFilter>('all')
  const [session, setSession] = useState<{ steps: Step[]; round: number } | null>(null)

  const matches = (r: RephrasingItem, lv: LevelFilter, k: KindFilter) =>
    (lv === 'all' || r.level === lv) && (k === 'all' || r.kind === k)
  const filtered = REPHRASING_BANK.filter((r) => matches(r, level, kind))
  const levelsWithItems = LEVELS.filter((l) => REPHRASING_BANK.some((r) => r.level === l))
  const startsAtB1 = levelIndex(settings.level) < levelIndex('B1')

  const start = (round: number) =>
    setSession({ steps: shuffle(filtered).slice(0, SESSION_SIZE).map((r) => openStep(r)), round })

  if (session) {
    return (
      <Page>
        <PageHeader title="Rephrasing" />
        <SessionRunner
          key={session.round}
          steps={session.steps}
          label="Frase"
          onRestart={() => start(session.round + 1)}
          onExit={() => setSession(null)}
        />
      </Page>
    )
  }

  const size = Math.min(SESSION_SIZE, filtered.length)

  return (
    <Page>
      <PageHeader title="Rephrasing">
        Reescribe la frase con la palabra clave, como en el examen de Cambridge. Cada hueco acepta todas las formas
        válidas, con contracciones o sin ellas.
      </PageHeader>

      {startsAtB1 && (
        <p className="card mb-4 p-4 text-ink-soft">
          Tu nivel es {settings.level}: este ejercicio empieza en B1. Puedes probar ya los de B1 o dejarlo para más
          adelante.
        </p>
      )}

      <fieldset className="mb-4">
        <legend className="mb-2 font-semibold">Nivel</legend>
        <div className="flex flex-wrap gap-2">
          <Chip active={level === 'all'} onClick={() => setLevel('all')}>
            Todos ({REPHRASING_BANK.filter((r) => matches(r, 'all', kind)).length})
          </Chip>
          {levelsWithItems.map((l) => (
            <Chip key={l} active={level === l} onClick={() => setLevel(l)}>
              {l} ({REPHRASING_BANK.filter((r) => matches(r, l, kind)).length})
              {l === settings.level ? ' · tu nivel' : ''}
            </Chip>
          ))}
        </div>
      </fieldset>

      <fieldset className="mb-6">
        <legend className="mb-2 font-semibold">Tipo</legend>
        <div className="flex flex-wrap gap-2">
          {KINDS.map((k) => (
            <Chip key={k.id} active={kind === k.id} onClick={() => setKind(k.id)}>
              {k.label} ({REPHRASING_BANK.filter((r) => matches(r, level, k.id)).length})
            </Chip>
          ))}
        </div>
      </fieldset>

      <button type="button" className="btn btn-primary w-full" disabled={!filtered.length} onClick={() => start(0)}>
        {filtered.length ? `Empezar ${size} frases` : 'No hay frases con este filtro'}
      </button>
    </Page>
  )
}
