import { ChevronRight } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router'
import { useSettings } from '../../app/settings'
import { LEVELS } from '../../config'
import { GRAMMAR_TOPICS } from './content'
import { choiceStep, shuffle } from './logic'
import { SessionRunner } from './SessionRunner'
import { LevelChip, Page, PageHeader } from './ui'

export const GrammarList = () => {
  const { settings } = useSettings()
  return (
    <Page>
      <PageHeader title="Gramática">
        {GRAMMAR_TOPICS.length} temas de A1 a C1. Lee el apunte y haz las {GRAMMAR_TOPICS[0].questions.length} preguntas.
      </PageHeader>
      {LEVELS.map((level) => {
        const topics = GRAMMAR_TOPICS.filter((t) => t.level === level)
        if (!topics.length) return null
        return (
          <section key={level} className="mb-6" aria-labelledby={`g-${level}`}>
            <h2 id={`g-${level}`} className="mb-2 flex items-center gap-2 text-xl">
              Nivel {level}
              {level === settings.level && <span className="chip bg-mark-yellow text-[#1f2a44]">Tu nivel</span>}
            </h2>
            <ul className="flex flex-col gap-2">
              {topics.map((t) => (
                <li key={t.id}>
                  <Link to={`/practica/gramatica/${t.id}`} className="card flex min-h-16 items-center gap-3 p-4">
                    <span className="flex-1 font-semibold">{t.title}</span>
                    <span className="text-sm text-ink-soft">{t.questions.length} preguntas</span>
                    <ChevronRight className="size-5 text-ink-faint" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )
      })}
    </Page>
  )
}

export const GrammarTopicPage = () => {
  const { topicId } = useParams()
  const navigate = useNavigate()
  const topic = GRAMMAR_TOPICS.find((t) => t.id === topicId)
  const [round, setRound] = useState<number | null>(null)
  const steps = useMemo(
    () => (topic ? shuffle(topic.questions).map((q) => choiceStep(q)) : []),
    // Una tirada nueva en cada ronda.
    [topic, round],
  )

  if (!topic) return <Navigate to="/practica/gramatica" replace />

  if (round !== null) {
    return (
      <Page>
        <PageHeader title={topic.title} back="/practica/gramatica" backLabel="Gramática" />
        <SessionRunner
          key={round}
          steps={steps}
          label="Pregunta"
          onRestart={() => setRound(round + 1)}
          onExit={() => navigate('/practica/gramatica')}
        />
      </Page>
    )
  }

  return (
    <Page>
      <PageHeader title={topic.title} back="/practica/gramatica" backLabel="Gramática">
        <LevelChip level={topic.level} />
      </PageHeader>
      <section className="card paper-ruled p-5" aria-label="Apuntes">
        <h2 className="hand mb-2 text-ink-soft">Apuntes</h2>
        {topic.notes.split('\n').map((line) => (
          <p key={line} className="mb-3 leading-8 last:mb-0">
            {line}
          </p>
        ))}
      </section>
      <button type="button" className="btn btn-primary mt-6 w-full" onClick={() => setRound(0)}>
        Empezar las {topic.questions.length} preguntas
      </button>
    </Page>
  )
}
