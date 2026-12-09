import { isLearned } from '../../lib/srs'
import type { ProgressState } from '../../lib/progress'
import type { Level, Word } from '../../types'

export type StatusFilter = 'all' | 'new' | 'learning' | 'learned' | 'mistakes'
export type WordStatus = Exclude<StatusFilter, 'all'>

export type Filters = {
  query: string
  level: Level | 'all'
  topic: string
  status: StatusFilter
}

/** Minúsculas y sin tildes: "avión" y "avion" se encuentran igual. */
export const normalize = (s: string) =>
  s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim()

/** Estado de una palabra según el progreso. Los fallos pendientes mandan sobre el resto. */
export const statusOf = (id: string, progress: ProgressState): WordStatus => {
  if ((progress.mistakes[id] ?? 0) > 0) return 'mistakes'
  const card = progress.cards[id]
  if (!card) return 'new'
  return isLearned(card) ? 'learned' : 'learning'
}

export const matchesQuery = (word: Word, q: string) =>
  !q || normalize(word.en).includes(q) || word.es.some((t) => normalize(t).includes(q))

export const filterWords = (words: Word[], f: Filters, progress: ProgressState): Word[] => {
  const q = normalize(f.query)
  return words.filter(
    (w) =>
      (f.level === 'all' || w.level === f.level) &&
      (f.topic === 'all' || w.topics.includes(f.topic)) &&
      matchesQuery(w, q) &&
      (f.status === 'all' || statusOf(w.id, progress) === f.status),
  )
}
