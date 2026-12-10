import { useMemo, useRef, useState } from 'react'
import { useAuth } from '../../app/auth'
import { useProgress } from '../../app/progress'
import { checkAnswer } from '../../lib/answer'
import { gradeFor } from '../../lib/srs'
import { showResult } from '../../lib/resultFx'
import { sfx } from '../../lib/sfx'
import type { Word } from '../../types'
import type { Result } from './Exercises'
import { markIntroduced } from './newToday'
import { difficultyOf, prepareQuestion, type Direction, type Question, type WordIndexes } from './questions'
import { hashString, mulberry32 } from './rng'
import { isNewCard, retryTask, shouldRetry, type StudySource, type Task } from './session'
import type { Stats } from './SessionSummary'

type Args = {
  tasks: Task[]
  idx: WordIndexes
  direction: Direction
  canListen: boolean
  source: StudySource
  sound: boolean
}

const play = (kind: 'correct' | 'wrong') => {
  try {
    sfx[kind]()
  } catch {
    // Sin audio disponible: no pasa nada.
  }
}

/** Máquina de estados de una ronda: pregunta actual, respuesta, corrección, reinserción de fallos y estadísticas. */
export const useStudyRunner = ({ tasks, idx, direction, canListen, source, sound }: Args) => {
  const { userId } = useAuth()
  const { progress, recordReview, clearMistake } = useProgress()
  const cardsRef = useRef(progress.cards)
  cardsRef.current = progress.cards

  const queueRef = useRef(tasks)
  const [queueLength, setQueueLength] = useState(tasks.length)
  const [index, setIndex] = useState(0)
  const [value, setValue] = useState('')
  const [choice, setChoice] = useState<number | null>(null)
  const [flipped, setFlipped] = useState(false)
  const [result, setResult] = useState<Result | null>(null)
  const [done, setDone] = useState(false)
  const [stats, setStats] = useState<Stats>({ answered: 0, correct: 0, xp: 0, failedIds: [] })
  const fails = useRef<Record<string, number>>({})
  const retrySeq = useRef(0)

  const task = queueRef.current[index]
  const question: Question | null = useMemo(
    () => (task ? prepareQuestion(task, { idx, direction, canListen, rnd: mulberry32(hashString(task.key)) }) : null),
    [task, idx, direction, canListen],
  )

  /** Registra un repaso: FSRS + XP + sonido + estadísticas + reinserción si falla. */
  const settle = (word: Word, outcome: 'correct' | 'typo' | 'wrong', difficulty: 'recognize' | 'produce') => {
    const ok = outcome !== 'wrong'
    const xp = !ok ? 0 : difficulty === 'produce' ? 4 : 2
    const wasNew = isNewCard(cardsRef.current[word.id])
    recordReview(word.id, gradeFor(outcome, difficulty), xp)
    if (wasNew) markIntroduced(userId, word.id)
    if (ok && source === 'mistakes') clearMistake(word.id)
    if (!ok) {
      const n = (fails.current[word.id] ?? 0) + 1
      fails.current[word.id] = n
      if (shouldRetry(n)) {
        queueRef.current = [...queueRef.current, retryTask(word.id, ++retrySeq.current)]
        setQueueLength(queueRef.current.length)
      }
    }
    setStats((s) => ({
      answered: s.answered + 1,
      correct: s.correct + (ok ? 1 : 0),
      xp: s.xp + xp,
      failedIds: !ok && !s.failedIds.includes(word.id) ? [...s.failedIds, word.id] : s.failedIds,
    }))
    // XP ganados: 0 significa fallo.
    return xp
  }

  const advance = () => {
    setResult(null)
    setValue('')
    setChoice(null)
    setFlipped(false)
    if (index + 1 >= queueRef.current.length) setDone(true)
    else setIndex(index + 1)
  }

  const submit = () => {
    if (!question || result) return
    if (question.kind === 'choice') {
      if (choice === null) return
      const picked = question.options[choice]
      const xp = settle(question.word, picked.correct ? 'correct' : 'wrong', 'recognize')
      const ok = xp > 0
      showResult(ok, xp)
      if (sound) play(ok ? 'correct' : 'wrong')
      setResult({ verdict: picked.correct ? 'correct' : 'wrong', given: picked.text })
    } else if (question.kind === 'type' || question.kind === 'listen' || question.kind === 'cloze') {
      const given = value.trim()
      if (!given) return
      const verdict = checkAnswer(given, question.accepted)
      const xp = settle(question.word, verdict, difficultyOf(question))
      const ok = xp > 0
      showResult(ok, xp)
      if (sound) play(ok ? 'correct' : 'wrong')
      setResult({ verdict, given })
    }
  }

  /** Tarjeta de repaso autoevaluada ("La sabía" / "Aún no"): se puntúa y se pasa a la siguiente. */
  const gradeCard = (known: boolean) => {
    if (!question || question.kind !== 'flashcard' || question.intro) return
    const xp = settle(question.word, known ? 'correct' : 'wrong', 'recognize')
    const ok = xp > 0
    showResult(ok, xp)
    if (sound) play(ok ? 'correct' : 'wrong')
    advance()
  }

  const finishMatch = (mistakesByWord: Record<string, number>) => {
    if (!question || question.kind !== 'match' || result) return
    let total = 0
    let xp = 0
    for (const pair of question.pairs) {
      const w = idx.byId.get(pair.wordId)
      const m = mistakesByWord[pair.wordId] ?? 0
      total += m
      if (w) xp += settle(w, m > 0 ? 'wrong' : 'correct', 'recognize')
    }
    showResult(total === 0, xp)
    if (sound) play(total ? 'wrong' : 'correct')
    setResult({ verdict: total ? 'wrong' : 'correct', given: '', mistakes: total })
  }

  /** Lo que hace el botón grande de abajo (y Enter). */
  const primary = () => {
    if (!question || done) return
    if (question.kind === 'flashcard') {
      if (!flipped) setFlipped(true)
      else if (question.intro) advance()
      else gradeCard(true)
      return
    }
    if (result) advance()
    else submit()
  }

  return {
    question,
    task,
    index,
    total: queueLength,
    progressPct: queueLength ? Math.round(((index + (result ? 1 : 0)) / queueLength) * 100) : 0,
    value,
    setValue,
    choice,
    setChoice,
    flipped,
    flip: () => setFlipped((f) => !f),
    result,
    done,
    stats,
    submit,
    primary,
    gradeCard,
    finishMatch,
  }
}
