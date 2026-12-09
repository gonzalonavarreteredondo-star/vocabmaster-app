/**
 * Convierte una tarea ("palabra X, modo Y") en la pregunta concreta que se pinta en pantalla:
 * opciones del test, hueco de la frase, respuestas aceptadas... Todo puro y reproducible.
 */
import { LEVELS } from '../../config'
import { normalize } from '../../lib/answer'
import type { Word } from '../../types'
import { shuffle } from './rng'
import type { Task } from './session'

export type Direction = 'en-es' | 'es-en'
export type Difficulty = 'recognize' | 'produce'

export type ChoiceOption = { text: string; correct: boolean }
export type MatchPair = { wordId: string; en: string; es: string }

export type Question =
  | { kind: 'flashcard'; key: string; word: Word; intro: boolean; direction: Direction }
  | { kind: 'choice'; key: string; word: Word; direction: Direction; prompt: string; options: ChoiceOption[]; answer: string }
  | { kind: 'type'; key: string; word: Word; direction: Direction; prompt: string; accepted: string[]; answer: string }
  | { kind: 'listen'; key: string; word: Word; accepted: string[]; answer: string }
  | { kind: 'cloze'; key: string; word: Word; before: string; after: string; hint: string; accepted: string[]; answer: string }
  | { kind: 'match'; key: string; pairs: MatchPair[] }

export const difficultyOf = (q: Question): Difficulty =>
  q.kind === 'type' || q.kind === 'listen' || q.kind === 'cloze' ? 'produce' : 'recognize'

/* ───────────── Índices (se construyen una vez por carga de palabras) ───────────── */

export type WordIndexes = {
  all: Word[]
  byId: Map<string, Word>
  byPos: Map<string, Word[]>
  /** traducción normalizada → palabras inglesas que la tienen (para aceptar sinónimos al escribir en inglés). */
  esToEn: Map<string, string[]>
}

export const buildIndexes = (words: Word[]): WordIndexes => {
  const byId = new Map<string, Word>()
  const byPos = new Map<string, Word[]>()
  const esToEn = new Map<string, string[]>()
  for (const w of words) {
    byId.set(w.id, w)
    const list = byPos.get(w.pos)
    if (list) list.push(w)
    else byPos.set(w.pos, [w])
    for (const es of w.es) {
      const key = normalize(es)
      if (!key) continue
      const ens = esToEn.get(key)
      if (!ens) esToEn.set(key, [w.en])
      else if (!ens.includes(w.en)) ens.push(w.en)
    }
  }
  return { all: words, byId, byPos, esToEn }
}

/* ───────────── Test de opciones ───────────── */

const levelDistance = (a: Word, b: Word) => Math.abs(LEVELS.indexOf(a.level) - LEVELS.indexOf(b.level))

const textOf = (w: Word, direction: Direction) => (direction === 'en-es' ? (w.es[0] ?? '') : w.en)

/**
 * Cuatro opciones: la correcta y tres distractores del mismo tipo gramatical y nivel parecido.
 * Nunca se repite una traducción ni se cuela un sinónimo de la respuesta correcta.
 */
export const buildChoiceOptions = (
  word: Word,
  direction: Direction,
  idx: WordIndexes,
  rnd: () => number,
  size = 4,
): ChoiceOption[] => {
  const correctText = textOf(word, direction)
  const bannedMeanings = new Set(word.es.map(normalize))
  const seen = new Set([normalize(correctText)])
  const picks: Word[] = []

  const tryAdd = (c: Word, accept: (c: Word) => boolean) => {
    if (picks.length >= size - 1 || c.id === word.id || c.en === word.en || !accept(c)) return
    if (c.es.some((e) => bannedMeanings.has(normalize(e)))) return
    const t = normalize(textOf(c, direction))
    if (!t || seen.has(t)) return
    seen.add(t)
    picks.push(c)
  }
  // En bancos pequeños recorremos todo; en el real basta con unos cuantos sorteos.
  const scan = (list: Word[], accept: (c: Word) => boolean) => {
    if (list.length <= 300) shuffle(list, rnd).forEach((c) => tryAdd(c, accept))
    else for (let i = 0; i < 90 && picks.length < size - 1; i++) tryAdd(list[Math.floor(rnd() * list.length)], accept)
  }

  const samePos = idx.byPos.get(word.pos) ?? []
  scan(samePos, (c) => levelDistance(c, word) <= 1)
  scan(samePos, () => true)
  scan(idx.all, () => true)

  return shuffle([{ text: correctText, correct: true }, ...picks.map((c) => ({ text: textOf(c, direction), correct: false }))], rnd)
}

/* ───────────── Hueco en la frase de ejemplo ───────────── */

const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

export type Cloze = { before: string; after: string; matched: string }

/** Busca la palabra (o una forma flexionada: eat → eats) en `ex.en`. Devuelve null si no aparece. */
export const makeCloze = (word: Word): Cloze | null => {
  const sentence = word.ex?.en
  if (!sentence || !word.en.trim()) return null
  const tokens = word.en.trim().split(/\s+/).map(escapeRegExp)
  const build = (first: string) => new RegExp(`(^|[^\\p{L}])(${[first, ...tokens.slice(1)].join('\\s+')})(?![\\p{L}])`, 'iu')

  let m = build(tokens[0]).exec(sentence)
  if (!m) {
    const raw = word.en.trim().split(/\s+/)[0]
    const stem = raw.replace(/(e|y)$/i, '')
    if (stem.length >= 3) m = build(`${escapeRegExp(stem)}\\p{L}{0,4}`).exec(sentence)
  }
  if (!m) return null
  const start = m.index + m[1].length
  return { before: sentence.slice(0, start), after: sentence.slice(start + m[2].length), matched: m[2] }
}

/* ───────────── Pregunta completa ───────────── */

export type PrepareCtx = {
  idx: WordIndexes
  direction: Direction
  canListen: boolean
  rnd: () => number
}

export const prepareQuestion = (task: Task, ctx: PrepareCtx): Question => {
  const { idx, direction, canListen, rnd } = ctx
  const word = idx.byId.get(task.wordIds[0])
  if (!word) throw new Error(`Palabra desconocida: ${task.wordIds[0]}`)
  const key = task.key

  const typed = (): Question => {
    if (direction === 'es-en') {
      const accepted = [...new Set([word.en, ...(idx.esToEn.get(normalize(word.es[0] ?? '')) ?? [])])]
      return { kind: 'type', key, word, direction, prompt: word.es[0] ?? '', accepted, answer: word.en }
    }
    return { kind: 'type', key, word, direction, prompt: word.en, accepted: word.es, answer: word.es[0] ?? '' }
  }

  switch (task.mode) {
    case 'flashcard':
      return { kind: 'flashcard', key, word, intro: task.intro === true, direction }
    case 'match': {
      const pairs = task.wordIds.flatMap((id) => {
        const w = idx.byId.get(id)
        return w ? [{ wordId: id, en: w.en, es: w.es[0] ?? '' }] : []
      })
      if (pairs.length >= 2) return { kind: 'match', key, pairs }
      return prepareQuestion({ ...task, mode: 'choice' }, ctx)
    }
    case 'choice': {
      const options = buildChoiceOptions(word, direction, idx, rnd)
      if (options.length < 2) return typed()
      const prompt = direction === 'en-es' ? word.en : (word.es[0] ?? '')
      return { kind: 'choice', key, word, direction, prompt, options, answer: textOf(word, direction) }
    }
    case 'listen':
      if (!canListen) return typed()
      return { kind: 'listen', key, word, accepted: [word.en], answer: word.en }
    case 'cloze': {
      const cloze = makeCloze(word)
      if (!cloze) return canListen ? prepareQuestion({ ...task, mode: 'listen' }, ctx) : typed()
      return {
        kind: 'cloze',
        key,
        word,
        before: cloze.before,
        after: cloze.after,
        hint: word.ex?.es ?? '',
        accepted: [...new Set([cloze.matched, word.en])],
        answer: cloze.matched,
      }
    }
    case 'type':
      return typed()
  }
}
