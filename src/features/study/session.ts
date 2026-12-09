/**
 * Construcción de la sesión de estudio (funciones puras, sin React).
 * 1) selectWords: qué palabras entran (vencidas primero, luego nuevas hasta el límite diario).
 * 2) planTasks: en qué orden y con qué tipo de ejercicio se practica cada una.
 */
import { normalize } from '../../lib/answer'
import { LEVELS } from '../../config'
import type { DayKey } from '../../lib/progress'
import { isDue, State, type StoredCard } from '../../lib/srs'
import type { Level, StudyMode, Word } from '../../types'
import { hashString, mulberry32 } from './rng'

/** `class`: palabras de una clase, pasadas por sessionStorage desde la sección Clases. */
export type StudySource = 'today' | 'mistakes' | 'topic' | 'level' | 'new' | 'class'

export const SOURCES: readonly StudySource[] = ['today', 'mistakes', 'topic', 'level', 'new', 'class']
export const STUDY_MODES: readonly StudyMode[] = ['flashcard', 'choice', 'type', 'listen', 'cloze', 'match']
export const DEFAULT_SESSION_SIZE = 15
export const MATCH_SIZE = 5

export type StudyParams = {
  source: StudySource
  topic: string | null
  level: Level | null
  mode: StudyMode | null
  n: number
}

export const parseStudyParams = (sp: URLSearchParams): StudyParams => {
  const rawSource = sp.get('source')
  const topic = sp.get('topic') || null
  const levelParam = sp.get('level')
  const level = LEVELS.find((l) => l === levelParam) ?? null
  let source: StudySource = SOURCES.find((s) => s === rawSource) ?? (topic ? 'topic' : level ? 'level' : 'today')
  if (source === 'topic' && !topic) source = 'today'
  if (source === 'level' && !level) source = 'today'
  const mode = STUDY_MODES.find((m) => m === sp.get('mode')) ?? null
  const nRaw = Number(sp.get('n'))
  const n = Number.isFinite(nRaw) && nRaw > 0 ? Math.min(60, Math.max(3, Math.round(nRaw))) : DEFAULT_SESSION_SIZE
  return { source, topic, level, mode, n }
}

/* ───────────── Estado de cada tarjeta ───────────── */

export const isNewCard = (c: StoredCard | undefined): boolean => !c || c.state === State.New || c.reps === 0

export type Familiarity = 'new' | 'learning' | 'young' | 'mature'

export const familiarity = (c: StoredCard | undefined): Familiarity => {
  if (isNewCard(c) || !c) return 'new'
  if (c.state === State.Learning || c.state === State.Relearning || c.stability < 3) return 'learning'
  return c.stability < 14 ? 'young' : 'mature'
}

/* ───────────── 1. Qué palabras entran ───────────── */

export type Selection = { due: Word[]; fresh: Word[] }

export type SelectionInput = {
  words: Word[]
  cards: Record<string, StoredCard>
  mistakes: Record<string, number>
  params: StudyParams
  userLevel: Level
  topics: string[]
  newPerDay: number
  introducedToday: number
  now: number
  dayKey: DayKey
}

const levelIndex = new Map<Level, number>(LEVELS.map((l, i) => [l, i]))

/** Nuevas por orden de interés: nivel del usuario, luego temas elegidos, y un desempate estable por día. */
export const rankFresh = (fresh: Word[], userLevel: Level, topics: string[], dayKey: DayKey): Word[] => {
  const user = levelIndex.get(userLevel) ?? 0
  const wanted = new Set(topics)
  return fresh
    .map((w) => ({
      w,
      k: Math.abs(user - (levelIndex.get(w.level) ?? user)) * 2 + (w.topics.some((t) => wanted.has(t)) ? 0 : 1),
      h: hashString(w.id + dayKey),
    }))
    .sort((a, b) => a.k - b.k || a.h - b.h)
    .map((x) => x.w)
}

const inScope = (w: Word, p: StudyParams) =>
  (p.source !== 'topic' || (p.topic !== null && w.topics.includes(p.topic))) &&
  (p.source !== 'level' || w.level === p.level)

export const selectWords = (input: SelectionInput): Selection => {
  const { words, cards, mistakes, params, now } = input
  const { source, n } = params

  if (source === 'mistakes') {
    const failed = words.filter((w) => (mistakes[w.id] ?? 0) > 0)
    failed.sort(
      (a, b) =>
        (mistakes[b.id] ?? 0) - (mistakes[a.id] ?? 0) || (cards[a.id]?.due ?? 0) - (cards[b.id]?.due ?? 0),
    )
    return { due: failed.slice(0, n), fresh: [] }
  }

  const due: Word[] = []
  const later: Word[] = []
  const unseen: Word[] = []
  for (const w of words) {
    if (!inScope(w, params)) continue
    const c = cards[w.id]
    if (isNewCard(c)) unseen.push(w)
    else if (c && isDue(c, now)) due.push(w)
    else later.push(w)
  }
  const byDue = (a: Word, b: Word) => (cards[a.id]?.due ?? 0) - (cards[b.id]?.due ?? 0)

  const dueList = source === 'new' ? [] : due.sort(byDue).slice(0, n)
  // Hoy se respeta el límite diario; si pides nuevas o un tema/nivel concreto, tú decides cuántas.
  const cap = source === 'today' ? Math.max(0, input.newPerDay - input.introducedToday) : Infinity
  const room = Math.max(0, Math.min(n - dueList.length, cap))
  const fresh = room > 0 ? rankFresh(unseen, input.userLevel, input.topics, input.dayKey).slice(0, room) : []

  // Un tema o nivel elegido a propósito nunca debe quedarse en blanco: adelantamos repasos.
  if ((source === 'topic' || source === 'level' || source === 'class') && dueList.length + fresh.length < n) {
    const extra = later.sort(byDue).slice(0, n - dueList.length - fresh.length)
    return { due: [...dueList, ...extra], fresh }
  }
  return { due: dueList, fresh }
}

export type PendingCounts = {
  /** Tarjetas vencidas entre las palabras cargadas. */
  due: number
  /** Palabras que nunca has visto. */
  unseen: number
  /** Cuántas nuevas te quedan hoy según tu límite diario. */
  newRemaining: number
  /** Nuevas que entrarían hoy en la sesión: min(restantes, sin ver). */
  newAvailable: number
}

export const countPending = (
  words: Word[],
  cards: Record<string, StoredCard>,
  newPerDay: number,
  introducedToday: number,
  now: number,
): PendingCounts => {
  let due = 0
  let unseen = 0
  for (const w of words) {
    const c = cards[w.id]
    if (isNewCard(c)) unseen++
    else if (c && isDue(c, now)) due++
  }
  const newRemaining = Math.max(0, newPerDay - introducedToday)
  return { due, unseen, newRemaining, newAvailable: Math.min(newRemaining, unseen) }
}

/* ───────────── 2. Qué ejercicio toca ───────────── */

export type Task = {
  key: string
  mode: StudyMode
  wordIds: string[]
  /** Presentación de una palabra nueva (no puntúa). */
  intro?: boolean
  retry?: boolean
}

/**
 * Cuanto mejor se conoce la palabra, más se produce:
 * aprendiendo → elegir; joven → oír o completar la frase; madura → escribir.
 */
export const pickMode = (card: StoredCard | undefined, word: Word, r: number, canListen: boolean): StudyMode => {
  const hasCloze = word.ex !== undefined
  const variety = (): StudyMode => (hasCloze && (r < 0.55 || !canListen) ? 'cloze' : canListen ? 'listen' : 'type')
  switch (familiarity(card)) {
    case 'new':
    case 'learning':
      return 'choice'
    case 'young':
      return variety()
    case 'mature':
      return r < 0.6 ? 'type' : variety()
  }
}

/** Reparte palabras en grupos de hasta 5 sin que dos de un mismo grupo compartan traducción o inglés. */
export const chunkForMatch = (words: Word[], size = MATCH_SIZE): Word[][] => {
  const groups: { words: Word[]; keys: Set<string> }[] = []
  for (const w of words) {
    const keys = [normalize(w.en), normalize(w.es[0] ?? '')]
    const g = groups.find((x) => x.words.length < size && keys.every((k) => !x.keys.has(k)))
    if (g) {
      g.words.push(w)
      keys.forEach((k) => g.keys.add(k))
    } else groups.push({ words: [w], keys: new Set(keys) })
  }
  return groups.map((g) => g.words)
}

export type PlanInput = {
  selection: Selection
  cards: Record<string, StoredCard>
  mode: StudyMode | null
  canListen: boolean
  seed: string
}

/** Cuántos ejercicios después de presentar una palabra nueva se le pregunta por primera vez. */
const QUIZ_GAP = 3

export const planTasks = ({ selection, cards, mode, canListen, seed }: PlanInput): Task[] => {
  const rnd = mulberry32(hashString(seed))
  let counter = 0
  const mk = (m: StudyMode, wordIds: string[], extra: Partial<Task> = {}): Task => ({
    key: `t${counter++}-${m}-${wordIds[0]}`,
    mode: m,
    wordIds,
    ...extra,
  })
  const { due, fresh } = selection
  const intros = fresh.map((w) => mk('flashcard', [w.id], { intro: true }))

  if (mode === 'match') {
    const groups = chunkForMatch([...due, ...fresh])
    return [...intros, ...groups.map((g) => (g.length > 1 ? mk('match', g.map((w) => w.id)) : mk('choice', [g[0].id])))]
  }

  let dueTasks = due.map((w) => mk(mode ?? pickMode(cards[w.id], w, rnd(), canListen), [w.id]))

  // En modo automático, cinco palabras de "reconocer" se juntan en una mini-ronda de emparejar.
  if (mode === null) {
    const choiceWords = dueTasks.filter((t) => t.mode === 'choice').map((t) => due.find((w) => w.id === t.wordIds[0])!)
    const group = chunkForMatch(choiceWords).find((g) => g.length === MATCH_SIZE)
    if (group) {
      const ids = new Set(group.map((w) => w.id))
      const at = dueTasks.findIndex((t) => t.mode === 'choice' && ids.has(t.wordIds[0]))
      const match = mk('match', group.map((w) => w.id))
      dueTasks = dueTasks.flatMap((t, i) => (i === at ? [match] : t.mode === 'choice' && ids.has(t.wordIds[0]) ? [] : [t]))
    }
  }

  const quizMode: StudyMode = mode && mode !== 'flashcard' ? mode : 'choice'
  const out: Task[] = []
  let pending: { task: Task; wait: number }[] = []
  const push = (t: Task) => {
    out.push(t)
    pending.forEach((p) => p.wait--)
    out.push(...pending.filter((p) => p.wait <= 0).map((p) => p.task))
    pending = pending.filter((p) => p.wait > 0)
  }
  dueTasks.forEach(push)
  fresh.forEach((w, i) => {
    push(intros[i])
    pending.push({ task: mk(quizMode, [w.id]), wait: QUIZ_GAP })
  })
  out.push(...pending.map((p) => p.task))
  return out
}

/** Tarea para repetir al final de la sesión una palabra que se ha fallado. */
export const retryTask = (wordId: string, n: number): Task => ({
  key: `retry-${n}-${wordId}`,
  mode: 'choice',
  wordIds: [wordId],
  retry: true,
})

/** A la tercera vez que se falla en una sesión dejamos de insistir: ya aparecerá en "fallos". */
export const MAX_FAILS_PER_WORD = 3
export const shouldRetry = (failsSoFar: number) => failsSoFar < MAX_FAILS_PER_WORD
