/** Lógica pura de Práctica: corrección, mezcla, examen, guiones de listening y búsqueda de palabras. */
import { LEVELS } from '../../config'
import { checkAnswer, normalize, type Verdict } from '../../lib/answer'
import type { ChoiceQuestion, Level, RephrasingItem, Word } from '../../types'
import { GRAMMAR_TOPICS, LISTENING_SCENARIOS, READING_ARTICLES, REPHRASING_BANK } from './content'

// ---------- Niveles ----------

export const levelIndex = (level: Level) => LEVELS.indexOf(level)

export const isUpTo = (level: Level, max: Level) => levelIndex(level) <= levelIndex(max)

// ---------- Aleatoriedad ----------

export type Rng = () => number

export const shuffle = <T>(items: readonly T[], rng: Rng = Math.random): T[] => {
  const out = [...items]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

// ---------- Corrección de respuestas abiertas ----------

/**
 * `checkAnswer` perdona hasta 2 letras en respuestas largas. En gramática eso daría por buena
 * una forma incorrecta ("has been" / "had been"). Aquí una errata solo vale si cae en palabras
 * de 5 letras o más; las palabras cortas (auxiliares, artículos...) tienen que ser exactas.
 */
const isSafeTypo = (input: string, accept: string[]): boolean => {
  const given = normalize(input).split(' ')
  return accept.some((option) => {
    const target = normalize(option).split(' ')
    if (target.length !== given.length) return false
    return target.every((word, i) => word === given[i] || (word.length >= 5 && given[i].length >= 5))
  })
}

export const gradeOpen = (input: string, accept: string[]): Verdict => {
  const verdict = checkAnswer(input, accept)
  if (verdict !== 'typo') return verdict
  return isSafeTypo(input, accept) ? 'typo' : 'wrong'
}

export const isRight = (verdict: Verdict) => verdict !== 'wrong'

// ---------- Pasos de una sesión ----------

export type ChoiceStep = { kind: 'choice'; id: string; q: ChoiceQuestion; xp: number; track: boolean }
export type OpenStep = { kind: 'open'; id: string; item: RephrasingItem; xp: number; track: boolean }
export type Step = ChoiceStep | OpenStep

export const XP_CHOICE = 3

export const xpForRephrasing = (level: Level) => (level === 'B1' ? 3 : level === 'B2' ? 4 : 5)

export const choiceStep = (q: ChoiceQuestion, track = true, xp = XP_CHOICE): ChoiceStep => ({
  kind: 'choice',
  id: q.id,
  q,
  xp,
  track,
})

export const openStep = (item: RephrasingItem, track = true): OpenStep => ({
  kind: 'open',
  id: item.id,
  item,
  xp: xpForRephrasing(item.level),
  track,
})

/** Índice de todo lo que se puede fallar y repasar luego, por id. */
let stepIndex: Map<string, Step> | null = null

export const stepById = (id: string): Step | undefined => {
  if (!stepIndex) {
    stepIndex = new Map<string, Step>()
    for (const topic of GRAMMAR_TOPICS) for (const q of topic.questions) stepIndex.set(q.id, choiceStep(q))
    for (const item of REPHRASING_BANK) stepIndex.set(item.id, openStep(item))
    for (const sc of LISTENING_SCENARIOS) for (const q of sc.questions) stepIndex.set(q.id, choiceStep(q))
    for (const art of READING_ARTICLES) for (const q of art.questions) stepIndex.set(q.id, choiceStep(q))
  }
  return stepIndex.get(id)
}

// ---------- Examen ----------

export const EXAM_SIZES = [5, 10, 20] as const

export type ExamQuestion =
  | { kind: 'grammar'; q: ChoiceQuestion }
  | { kind: 'rephrasing'; item: RephrasingItem }
  | { kind: 'vocab'; q: ChoiceQuestion }

export const examQuestionId = (e: ExamQuestion) => (e.kind === 'rephrasing' ? e.item.id : e.q.id)

const vocabQuestion = (word: Word, pool: Word[], index: number, rng: Rng): ChoiceQuestion | null => {
  const toSpanish = index % 2 === 0
  const answerOf = (w: Word) => (toSpanish ? w.es[0] : w.en)
  const forbidden = new Set(toSpanish ? word.es.map(normalize) : [normalize(word.en)])
  const candidates = shuffle(pool, rng).filter((w) => w.id !== word.id && w.pos === word.pos)
  const fallback = shuffle(pool, rng).filter((w) => w.id !== word.id)
  const picked: string[] = []
  for (const w of [...candidates, ...fallback]) {
    const text = answerOf(w)
    if (!text || forbidden.has(normalize(text)) || picked.some((p) => normalize(p) === normalize(text))) continue
    picked.push(text)
    if (picked.length === 3) break
  }
  if (picked.length < 3) return null
  const options = shuffle([answerOf(word), ...picked], rng)
  return {
    id: `vocab-${word.id}-${toSpanish ? 'es' : 'en'}`,
    prompt: toSpanish ? `¿Qué significa «${word.en}»?` : `¿Cómo se dice «${word.es[0]}» en inglés?`,
    options,
    correct: [options.indexOf(answerOf(word))],
    explain: `«${word.en}» significa «${word.es.join(', ')}».${word.note ? ` ${word.note}` : ''}`,
  }
}

const grammarPool = (level: Level, minimum: number): ChoiceQuestion[] => {
  const within = GRAMMAR_TOPICS.filter((t) => isUpTo(t.level, level)).flatMap((t) => t.questions)
  if (within.length >= minimum) return within
  const next = LEVELS[Math.min(levelIndex(level) + 1, LEVELS.length - 1)]
  return GRAMMAR_TOPICS.filter((t) => isUpTo(t.level, next)).flatMap((t) => t.questions)
}

/** Mezcla gramática, rephrasing (si el nivel ya lo permite) y vocabulario del banco. */
export const buildExam = (size: number, level: Level, words: Word[], rng: Rng = Math.random): ExamQuestion[] => {
  const rephrasingPool = REPHRASING_BANK.filter((r) => isUpTo(r.level, level))
  const wantRephrasing = rephrasingPool.length ? Math.round(size * 0.3) : 0
  const wantGrammar = Math.round(size * (rephrasingPool.length ? 0.4 : 0.5))
  const grammar = shuffle(grammarPool(level, wantGrammar), rng).slice(0, wantGrammar)
  const rephrasing = shuffle(rephrasingPool, rng).slice(0, wantRephrasing)

  const vocab: ExamQuestion[] = []
  const vocabWanted = size - grammar.length - rephrasing.length
  for (const word of shuffle(words, rng)) {
    if (vocab.length >= vocabWanted) break
    const q = vocabQuestion(word, words, vocab.length, rng)
    if (q) vocab.push({ kind: 'vocab', q })
  }

  const all: ExamQuestion[] = [
    ...grammar.map((q): ExamQuestion => ({ kind: 'grammar', q })),
    ...rephrasing.map((item): ExamQuestion => ({ kind: 'rephrasing', item })),
    ...vocab,
  ]
  // Si el banco de palabras no cargó, se completa con más gramática.
  if (all.length < size) {
    const used = new Set(all.map(examQuestionId))
    const extra = shuffle(grammarPool(level, size), rng).filter((q) => !used.has(q.id))
    for (const q of extra) {
      if (all.length >= size) break
      all.push({ kind: 'grammar', q })
    }
  }
  return shuffle(all, rng).slice(0, size)
}

export const scoreOver10 = (correct: number, total: number) =>
  total === 0 ? 0 : Math.round((correct / total) * 100) / 10

export const formatScore = (score: number) => score.toFixed(1).replace('.', ',')

export const scoreVerdict = (score: number) =>
  score >= 9 ? 'Sobresaliente' : score >= 7 ? 'Notable' : score >= 5 ? 'Aprobado' : 'A repasar'

// ---------- Listening: guion con huecos ----------

export type ScriptPart = { type: 'text'; text: string } | { type: 'gap'; index: number; spoken: string }

export type ScriptSentence = {
  /** Quién habla, si la línea empieza por "Nombre: ". Solo en la primera frase de la línea. */
  speaker?: string
  parts: ScriptPart[]
  /** Lo que se oye, con el hueco ya relleno. */
  spoken: string
}

const GAP = /\[\[(\d+):([^\]]*)\]\]/g
const SPEAKER = /^([A-Z][a-z]+(?: [A-Z][a-z]+)?):\s+/

const toParts = (text: string): ScriptPart[] => {
  const parts: ScriptPart[] = []
  let last = 0
  for (const m of text.matchAll(GAP)) {
    if (m.index > last) parts.push({ type: 'text', text: text.slice(last, m.index) })
    parts.push({ type: 'gap', index: Number(m[1]), spoken: m[2] })
    last = m.index + m[0].length
  }
  if (last < text.length) parts.push({ type: 'text', text: text.slice(last) })
  return parts
}

export const parseScript = (script: string): ScriptSentence[] =>
  script
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .flatMap((line) => {
      const match = SPEAKER.exec(line)
      const body = match ? line.slice(match[0].length) : line
      return body
        .split(/(?<=[.!?])\s+/)
        .map((raw, i): ScriptSentence => ({
          speaker: i === 0 ? match?.[1] : undefined,
          parts: toParts(raw),
          spoken: raw.replace(GAP, (_, __, spoken: string) => spoken),
        }))
    })

export const scriptGapIndexes = (script: string) => [...script.matchAll(GAP)].map((m) => Number(m[1]))

export const scriptWordCount = (script: string) =>
  script
    .split('\n')
    .map((l) => l.replace(SPEAKER, ''))
    .join(' ')
    .replace(GAP, (_, __, spoken: string) => spoken)
    .split(/\s+/)
    .filter(Boolean).length

// ---------- Lectura: búsqueda de palabras ----------

export type WordIndex = Map<string, Word>

export const buildWordIndex = (words: Word[]): WordIndex => {
  const index: WordIndex = new Map()
  for (const w of words) {
    const key = w.en.toLowerCase()
    if (!index.has(key)) index.set(key, w)
    // Las formas en -ing/-ed vienen casi siempre de un verbo: lo guardamos aparte para preferirlo.
    if (w.pos.includes('verb') && w.pos !== 'adverb' && !index.has(`v:${key}`)) index.set(`v:${key}`, w)
  }
  return index
}

const stems = (word: string): string[] => {
  const out = [word]
  const add = (s: string) => s.length >= 2 && out.push(s)
  if (word.endsWith("'s")) add(word.slice(0, -2))
  if (word.endsWith('ies')) add(`${word.slice(0, -3)}y`)
  if (word.endsWith('ied')) add(`${word.slice(0, -3)}y`)
  if (word.endsWith('es')) add(word.slice(0, -2))
  if (word.endsWith('s')) add(word.slice(0, -1))
  if (word.endsWith('ed')) {
    add(word.slice(0, -2))
    add(word.slice(0, -1))
    if (/(.)\1ed$/.test(word)) add(word.slice(0, -3))
  }
  if (word.endsWith('ing')) {
    add(word.slice(0, -3))
    add(`${word.slice(0, -3)}e`)
    if (/(.)\1ing$/.test(word)) add(word.slice(0, -4))
  }
  if (word.endsWith('er')) add(word.slice(0, -2))
  if (word.endsWith('est')) add(word.slice(0, -3))
  if (word.endsWith('ly')) add(word.slice(0, -2))
  return out
}

export const findWord = (index: WordIndex, raw: string): Word | undefined => {
  const clean = raw.toLowerCase().replace(/[’]/g, "'").replace(/^[^a-z]+|[^a-z]+$/g, '')
  if (!clean) return undefined
  const inflected = /(ing|ed)$/.test(clean)
  for (const candidate of stems(clean)) {
    const found = (inflected && candidate !== clean && index.get(`v:${candidate}`)) || index.get(candidate)
    if (found) return found
  }
  return undefined
}

/** Divide un texto en trozos; los impares son palabras en inglés. */
export const splitWords = (text: string): string[] => text.split(/([A-Za-z]+(?:['’-][A-Za-z]+)*)/)

export const countWords = (text: string) => text.split(/\s+/).filter(Boolean).length
