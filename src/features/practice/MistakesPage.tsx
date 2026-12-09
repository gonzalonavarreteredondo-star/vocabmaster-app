import { useState } from 'react'
import { useNavigate } from 'react-router'
import { shuffle, stepById, type Step } from './logic'
import { SessionRunner } from './SessionRunner'
import { useMistakeIds } from './storage'
import { EmptyNote, Page, PageHeader } from './ui'

const SESSION_SIZE = 10

export const MistakesPage = () => {
  const ids = useMistakeIds()
  const navigate = useNavigate()
  const [session, setSession] = useState<{ steps: Step[]; round: number } | null>(null)

  // Si un ejercicio se retiró del contenido, no se puede repasar: se ignora.
  const pending = ids.map(stepById).filter((s): s is Step => s !== undefined)

  const start = (round: number) => setSession({ steps: shuffle(pending).slice(0, SESSION_SIZE), round })

  if (session) {
    return (
      <Page>
        <PageHeader title="Repasar mis fallos" />
        <SessionRunner
          key={session.round}
          steps={session.steps}
          label="Fallo"
          onRestart={pending.length ? () => start(session.round + 1) : undefined}
          onExit={() => {
            setSession(null)
            navigate('/practica')
          }}
        />
      </Page>
    )
  }

  return (
    <Page>
      <PageHeader title="Repasar mis fallos">
        Aquí vuelven los ejercicios que fallaste. Si aciertas uno, desaparece de la lista.
      </PageHeader>
      {pending.length === 0 ? (
        <EmptyNote>
          <p className="hand text-ok">Nada que repasar</p>
          <p>Cuando falles algo en gramática, rephrasing, listening o lectura, lo encontrarás aquí.</p>
        </EmptyNote>
      ) : (
        <>
          <p className="card p-4">
            Tienes <strong>{pending.length}</strong> {pending.length === 1 ? 'ejercicio pendiente' : 'ejercicios pendientes'}.
            Cada sesión repasa hasta {SESSION_SIZE}.
          </p>
          <button type="button" className="btn btn-primary mt-6 w-full" onClick={() => start(0)}>
            Repasar {Math.min(SESSION_SIZE, pending.length)}
          </button>
        </>
      )}
    </Page>
  )
}
