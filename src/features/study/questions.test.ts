import { describe, expect, it } from 'vitest'
import { checkAnswer } from '../../lib/answer'
import type { Word } from '../../types'
import { buildChoiceOptions, buildIndexes, makeCloze, prepareQuestion, type PrepareCtx } from './questions'
import { mulberry32 } from './rng'
import type { Task } from './session'

const word = (id: string, over: Partial<Word> = {}): Word => ({
  id,
  en: id,
  pos: 'noun',
  level: 'A1',
  es: [`${id}-es`],
  topics: [],
  ...over,
})

const bank: Word[] = [
  word('house', { es: ['casa'], ex: { en: 'Their house is near the beach.', es: 'Su casa está cerca de la playa.' } }),
  word('home', { es: ['hogar', 'casa'] }),
  word('dog', { es: ['perro'] }),
  word('cat', { es: ['gato'] }),
  word('table', { es: ['mesa'] }),
  word('chair', { es: ['silla'] }),
  word('eat', { pos: 'verb', es: ['comer'], ex: { en: 'She eats breakfast at eight.', es: 'Desayuna a las ocho.' } }),
  word('sleep', { pos: 'verb', es: ['dormir'] }),
]
const idx = buildIndexes(bank)
const ctx = (over: Partial<PrepareCtx> = {}): PrepareCtx => ({ idx, direction: 'en-es', canListen: true, rnd: mulberry32(7), ...over })
const task = (mode: Task['mode'], id: string): Task => ({ key: `k-${id}`, mode, wordIds: [id] })

describe('buildChoiceOptions', () => {
  it('incluye la correcta una sola vez, sin duplicados y sin sinónimos de ella', () => {
    for (let seed = 1; seed < 40; seed++) {
      const opts = buildChoiceOptions(bank[0], 'en-es', idx, mulberry32(seed))
      const texts = opts.map((o) => o.text)
      expect(new Set(texts).size).toBe(texts.length)
      expect(opts.filter((o) => o.correct)).toHaveLength(1)
      expect(opts.find((o) => o.correct)?.text).toBe('casa')
      expect(texts).not.toContain('hogar') // "home" también significa casa
      expect(opts).toHaveLength(4)
    }
  })
  it('prefiere el mismo tipo gramatical', () => {
    const opts = buildChoiceOptions(bank[6], 'en-es', idx, mulberry32(3)) // verbo
    expect(opts.map((o) => o.text)).toContain('dormir')
  })
  it('en es→en las opciones son palabras inglesas', () => {
    const opts = buildChoiceOptions(bank[2], 'es-en', idx, mulberry32(3))
    expect(opts.find((o) => o.correct)?.text).toBe('dog')
  })
  it('con muy pocas palabras devuelve menos opciones, no se rompe', () => {
    const tiny = buildIndexes(bank.slice(2, 4))
    expect(buildChoiceOptions(bank[2], 'en-es', tiny, mulberry32(1))).toHaveLength(2)
    expect(buildChoiceOptions(bank[2], 'en-es', buildIndexes([bank[2]]), mulberry32(1))).toHaveLength(1)
  })
})

describe('makeCloze', () => {
  it('encuentra la palabra exacta', () => {
    expect(makeCloze(bank[0])).toEqual({ before: 'Their ', after: ' is near the beach.', matched: 'house' })
  })
  it('encuentra formas flexionadas', () => {
    expect(makeCloze(bank[6])?.matched).toBe('eats')
  })
  it('null si no hay ejemplo o la palabra no aparece', () => {
    expect(makeCloze(bank[2])).toBeNull()
    expect(makeCloze(word('x', { en: 'banana', ex: { en: 'I like apples.', es: '' } }))).toBeNull()
  })
  it('frases hechas de varias palabras', () => {
    const w = word('p', { en: 'give up', ex: { en: 'Never give up!', es: '' } })
    expect(makeCloze(w)?.matched).toBe('give up')
  })
})

describe('prepareQuestion', () => {
  it('cloze sin ejemplo cae a listen, y a type si no se puede oír', () => {
    expect(prepareQuestion(task('cloze', 'dog'), ctx()).kind).toBe('listen')
    expect(prepareQuestion(task('cloze', 'dog'), ctx({ canListen: false })).kind).toBe('type')
  })
  it('listen sin voz cae a type', () => {
    expect(prepareQuestion(task('listen', 'dog'), ctx({ canListen: false })).kind).toBe('type')
  })
  it('type en→es acepta todas las traducciones', () => {
    const q = prepareQuestion(task('type', 'home'), ctx())
    if (q.kind !== 'type') throw new Error('esperaba type')
    expect(checkAnswer('casa', q.accepted)).toBe('correct')
    expect(checkAnswer('Hogar', q.accepted)).toBe('correct')
  })
  it('type es→en acepta sinónimos con la misma traducción', () => {
    const q = prepareQuestion(task('type', 'house'), ctx({ direction: 'es-en' }))
    if (q.kind !== 'type') throw new Error('esperaba type')
    expect(q.prompt).toBe('casa')
    expect(checkAnswer('home', q.accepted)).toBe('correct')
    expect(checkAnswer('house', q.accepted)).toBe('correct')
    expect(checkAnswer('dog', q.accepted)).toBe('wrong')
  })
  it('cloze acepta la forma de la frase y la base', () => {
    const q = prepareQuestion(task('cloze', 'eat'), ctx())
    if (q.kind !== 'cloze') throw new Error('esperaba cloze')
    expect(checkAnswer('eats', q.accepted)).toBe('correct')
    expect(checkAnswer('eat', q.accepted)).toBe('correct')
  })
  it('match con una sola pareja válida cae a choice', () => {
    const q = prepareQuestion({ key: 'm', mode: 'match', wordIds: ['dog'] }, ctx())
    expect(q.kind).toBe('choice')
  })
  it('flashcard conserva el flag intro', () => {
    const q = prepareQuestion({ ...task('flashcard', 'dog'), intro: true }, ctx())
    expect(q).toMatchObject({ kind: 'flashcard', intro: true })
  })
})
