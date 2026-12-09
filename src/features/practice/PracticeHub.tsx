import { BookOpen, ClipboardCheck, Headphones, PencilLine, RotateCcw, Shuffle, type LucideIcon } from 'lucide-react'
import { Link, Navigate, Route, Routes } from 'react-router'
import { useSettings } from '../../app/settings'
import { GRAMMAR_TOPICS, LISTENING_SCENARIOS, READING_ARTICLES, REPHRASING_BANK } from './content'
import { ExamPage } from './ExamPage'
import { GrammarList, GrammarTopicPage } from './GrammarPages'
import { ListeningList, ListeningPage } from './ListeningPages'
import { MistakesPage } from './MistakesPage'
import { ReadingList, ReadingPage } from './ReadingPages'
import { RephrasingPage } from './RephrasingPage'
import { useMistakeIds } from './storage'
import { Page } from './ui'

type Section = {
  to: string
  title: string
  blurb: string
  icon: LucideIcon
  color: string
  /** Cuántos ejercicios hay en el nivel del usuario y en total. */
  mine: number
  total: number
  unit: string
}

const PracticeHome = () => {
  const { settings } = useSettings()
  const mistakes = useMistakeIds()
  const level = settings.level
  const count = (items: { level: string }[]) => items.filter((i) => i.level === level).length

  const sections: Section[] = [
    { to: 'gramatica', title: 'Gramática', blurb: 'Apuntes breves y preguntas con explicación.', icon: PencilLine, color: 'mark-yellow', mine: count(GRAMMAR_TOPICS), total: GRAMMAR_TOPICS.length, unit: 'temas' },
    { to: 'rephrasing', title: 'Rephrasing', blurb: 'Transformaciones tipo Cambridge, con todas las respuestas válidas.', icon: Shuffle, color: 'mark-pink', mine: count(REPHRASING_BANK), total: REPHRASING_BANK.length, unit: 'frases' },
    { to: 'escucha', title: 'Listening', blurb: 'Audios por frases, huecos y preguntas.', icon: Headphones, color: 'mark-blue', mine: count(LISTENING_SCENARIOS), total: LISTENING_SCENARIOS.length, unit: 'audios' },
    { to: 'lectura', title: 'Lectura', blurb: 'Textos con traducción al tocar cada palabra.', icon: BookOpen, color: 'mark-green', mine: count(READING_ARTICLES), total: READING_ARTICLES.length, unit: 'textos' },
  ]

  return (
    <Page>
      <h1 className="text-3xl">Práctica</h1>
      <p className="hand mb-5 text-ink-soft">Tu nivel ahora: {level}. Lo puedes cambiar en tu perfil.</p>

      <ul className="flex flex-col gap-3">
        {sections.map(({ to, title, blurb, icon: Icon, color, mine, total, unit }) => (
          <li key={to}>
            <Link to={`/practica/${to}`} className="card flex min-h-20 items-center gap-4 p-4">
              <span className="grid size-12 shrink-0 place-items-center rounded-2xl text-[#1f2a44]" style={{ background: `var(--color-${color})` }}>
                <Icon className="size-6" aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-display text-xl">{title}</span>
                <span className="block text-sm text-ink-soft">{blurb}</span>
                <span className="mt-1 block text-sm font-semibold">
                  {mine > 0 ? `${mine} ${unit} de nivel ${level}` : `Aún no hay ${unit} de nivel ${level}`}
                  <span className="font-normal text-ink-faint"> · {total} en total</span>
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>

      <h2 className="mb-3 mt-8 text-xl">Ponte a prueba</h2>
      <ul className="grid gap-3 sm:grid-cols-2">
        <li>
          <Link to="/practica/examen" className="card flex min-h-20 items-center gap-4 p-4">
            <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-mark-orange text-[#1f2a44]">
              <ClipboardCheck className="size-6" aria-hidden />
            </span>
            <span>
              <span className="block font-display text-xl">Examen</span>
              <span className="block text-sm text-ink-soft">5, 10 o 20 preguntas con nota sobre 10.</span>
            </span>
          </Link>
        </li>
        <li>
          <Link to="/practica/repasar" className="card flex min-h-20 items-center gap-4 p-4">
            <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-paper-3">
              <RotateCcw className="size-6" aria-hidden />
            </span>
            <span>
              <span className="block font-display text-xl">Repasar mis fallos</span>
              <span className="block text-sm text-ink-soft">
                {mistakes.length > 0
                  ? `${mistakes.length} ${mistakes.length === 1 ? 'pendiente' : 'pendientes'}.`
                  : 'Aún no tienes fallos guardados.'}
              </span>
            </span>
          </Link>
        </li>
      </ul>
    </Page>
  )
}

export const PracticeHub = () => (
  <Routes>
    <Route index element={<PracticeHome />} />
    <Route path="gramatica" element={<GrammarList />} />
    <Route path="gramatica/:topicId" element={<GrammarTopicPage />} />
    <Route path="rephrasing" element={<RephrasingPage />} />
    <Route path="escucha" element={<ListeningList />} />
    <Route path="escucha/:id" element={<ListeningPage />} />
    <Route path="lectura" element={<ReadingList />} />
    <Route path="lectura/:id" element={<ReadingPage />} />
    <Route path="examen" element={<ExamPage />} />
    <Route path="repasar" element={<MistakesPage />} />
    <Route path="*" element={<Navigate to="/practica" replace />} />
  </Routes>
)
