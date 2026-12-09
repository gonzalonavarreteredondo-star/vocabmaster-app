import { ChevronRight, Volume2, X } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router'
import { useSettings } from '../../app/settings'
import { LEVELS } from '../../config'
import { canSpeak, speak } from '../../lib/speech'
import { loadAll, posLabel } from '../../lib/words'
import type { ReadingArticle } from '../../types'
import { READING_ARTICLES } from './content'
import { buildWordIndex, choiceStep, countWords, findWord, splitWords, type WordIndex } from './logic'
import { SessionRunner } from './SessionRunner'
import { LevelChip, Page, PageHeader } from './ui'

// ---------- Lista ----------

export const ReadingList = () => {
  const { settings } = useSettings()
  return (
    <Page>
      <PageHeader title="Lectura">
        {READING_ARTICLES.length} textos de A1 a C1. Toca una palabra en inglés para ver su traducción.
      </PageHeader>
      {LEVELS.map((level) => {
        const items = READING_ARTICLES.filter((a) => a.level === level)
        if (!items.length) return null
        return (
          <section key={level} className="mb-6" aria-labelledby={`r-${level}`}>
            <h2 id={`r-${level}`} className="mb-2 flex items-center gap-2 text-xl">
              Nivel {level}
              {level === settings.level && <span className="chip bg-mark-yellow text-[#1f2a44]">Tu nivel</span>}
            </h2>
            <ul className="flex flex-col gap-2">
              {items.map((a) => (
                <li key={a.id}>
                  <Link to={`/practica/lectura/${a.id}`} className="card flex min-h-16 items-center gap-3 p-4">
                    <span className="flex-1">
                      <span className="block font-semibold" lang="en">
                        {a.title}
                      </span>
                      <span className="text-sm text-ink-soft">
                        {countWords(a.body)} palabras · {a.questions.length} preguntas
                      </span>
                    </span>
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

// ---------- Banco de palabras (memoizado) ----------

let wordIndexPromise: Promise<WordIndex> | null = null

const getWordIndex = () => {
  wordIndexPromise ??= loadAll()
    .then(buildWordIndex)
    .catch((error: unknown) => {
      wordIndexPromise = null
      throw error
    })
  return wordIndexPromise
}

type IndexState = { status: 'loading' } | { status: 'ready'; index: WordIndex } | { status: 'error' }

const useWordIndex = (): IndexState => {
  const [state, setState] = useState<IndexState>({ status: 'loading' })
  useEffect(() => {
    let alive = true
    getWordIndex().then(
      (index) => alive && setState({ status: 'ready', index }),
      () => alive && setState({ status: 'error' }),
    )
    return () => {
      alive = false
    }
  }, [])
  return state
}

// ---------- Hoja con la traducción ----------

const WordSheet = ({ raw, state, accent, onClose }: { raw: string; state: IndexState; accent: string; onClose: () => void }) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const word = state.status === 'ready' ? findWord(state.index, raw) : undefined

  return (
    <div
      role="dialog"
      aria-label={`Traducción de ${raw}`}
      className="card fixed inset-x-3 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-40 p-4 md:inset-x-auto md:bottom-6 md:right-8 md:w-96"
    >
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1" aria-live="polite">
          <p className="font-display text-2xl" lang="en">
            {word?.en ?? raw}
            {word?.ipa && <span className="ml-2 font-sans text-base text-ink-soft">/{word.ipa.replace(/\//g, '')}/</span>}
          </p>
          {state.status === 'loading' && <p className="text-ink-soft">Buscando en el banco de palabras…</p>}
          {state.status === 'error' && (
            <p className="text-ink-soft">No he podido cargar el banco de palabras. Revisa tu conexión.</p>
          )}
          {state.status === 'ready' && word && (
            <>
              <p className="mt-1 text-lg">
                <span className="mark">{word.es.join(', ')}</span>
                <span className="ml-2 text-sm text-ink-soft">{posLabel(word.pos)}</span>
              </p>
              {word.note && <p className="mt-1 text-sm text-ink-soft">{word.note}</p>}
            </>
          )}
          {state.status === 'ready' && !word && (
            <p className="hand mt-1 text-ink-soft">Esta palabra aún no está en el banco.</p>
          )}
        </div>
        {canSpeak() && (
          <button
            type="button"
            className="btn btn-ghost size-12 shrink-0 p-0"
            aria-label="Escuchar la palabra"
            onClick={() => speak(word?.en ?? raw, accent, 0.9)}
          >
            <Volume2 className="size-5" aria-hidden />
          </button>
        )}
        <button type="button" className="btn btn-ghost size-12 shrink-0 p-0" aria-label="Cerrar" onClick={onClose}>
          <X className="size-5" aria-hidden />
        </button>
      </div>
    </div>
  )
}

// ---------- Texto ----------

const Paragraph = ({ text, selected, onPick }: { text: string; selected: string | null; onPick: (w: string) => void }) => (
  <p className="mb-5 text-lg leading-9" lang="en">
    {splitWords(text).map((chunk, i) =>
      i % 2 === 0 ? (
        chunk
      ) : (
        <button
          key={i}
          type="button"
          onClick={() => onPick(chunk)}
          className={`inline rounded-sm px-px text-left ${selected?.toLowerCase() === chunk.toLowerCase() ? 'mark' : 'hover:bg-mark-yellow/50'}`}
        >
          {chunk}
        </button>
      ),
    )}
  </p>
)

export const ReadingPage = () => {
  const { id } = useParams()
  const article = READING_ARTICLES.find((a) => a.id === id)
  if (!article) return <Navigate to="/practica/lectura" replace />
  return <ReadingExercise key={article.id} article={article} />
}

const ReadingExercise = ({ article }: { article: ReadingArticle }) => {
  const { settings } = useSettings()
  const navigate = useNavigate()
  const words = useWordIndex()
  const [selected, setSelected] = useState<string | null>(null)
  const [showQuestions, setShowQuestions] = useState(false)
  const [round, setRound] = useState(0)
  const steps = useMemo(() => article.questions.map((q) => choiceStep(q)), [article])

  return (
    <Page>
      <PageHeader title={article.title} back="/practica/lectura" backLabel="Lectura">
        <LevelChip level={article.level} /> <span className="ml-1 text-sm">{countWords(article.body)} palabras</span>
      </PageHeader>

      <p className="mb-4 text-sm text-ink-soft">Toca una palabra en inglés para ver su traducción.</p>

      <article className="paper-ruled rounded-2xl border border-rule p-4 md:p-6">
        {article.body.split('\n\n').map((p) => (
          <Paragraph key={p} text={p} selected={selected} onPick={setSelected} />
        ))}
      </article>

      {selected && !showQuestions && (
        <WordSheet raw={selected} state={words} accent={settings.accent} onClose={() => setSelected(null)} />
      )}

      {!showQuestions ? (
        <button
          type="button"
          className="btn btn-primary mt-6 w-full"
          onClick={() => {
            setSelected(null)
            setShowQuestions(true)
          }}
        >
          Ya lo he leído: ir a las {article.questions.length} preguntas
        </button>
      ) : (
        <section className="mt-8" aria-label="Preguntas de comprensión">
          <h2 className="mb-4 text-2xl">Comprensión</h2>
          <SessionRunner
            key={round}
            steps={steps}
            label="Pregunta"
            onRestart={() => setRound(round + 1)}
            onExit={() => navigate('/practica/lectura')}
          />
        </section>
      )}
    </Page>
  )
}
