import { describe, expect, it } from 'vitest'
import { review, Rating, type StoredCard } from '../../lib/srs'
import type { Level, Word } from '../../types'
import { countIntroducedToday } from './newToday'
import {
  chunkForMatch,
  countPending,
  parseStudyParams,
  pickMode,
  planTasks,
  retryTask,
  selectWords,
  shouldRetry,
  type SelectionInput,
  type StudyParams,
} from './session'

const NOW = new Date('2026-03-10T12:00:00').getTime()
const DAY = '2026-03-10'

const word = (id: string, over: Partial<Word> = {}): Word => ({
  id,
  en: id,
  pos: 'noun',
  level: 'A1',
  es: [`${id}-es`],
  topics: [],
  ex: { en: `This is a ${id}.`, es: 'Esto es.' },
  ...over,
})

/** Tarjeta repasada hace `daysAgo` días y que vence hace `overdue` días (negativo = en el futuro). */
const card = (daysAgo: number, overdue: number, rating: 3 | 1 = Rating.Good): StoredCard => {
  const c = review(undefined, rating, new Date(NOW - daysAgo * 86_400_000))
  return { ...c, due: NOW - overdue * 86_400_000 }
}

const params = (over: Partial<StudyParams> = {}): StudyParams => ({
  source: 'today',
  topic: null,
  level: null,
  mode: null,
  n: 15,
  ...over,
})

const input = (words: Word[], over: Partial<SelectionInput> = {}): SelectionInput => ({
  words,
  cards: {},
  mistakes: {},
  params: params(),
  userLevel: 'A1',
  topics: [],
  newPerDay: 10,
  introducedToday: 0,
  now: NOW,
  dayKey: DAY,
  ...over,
})

const ids = (ws: Word[]) => ws.map((w) => w.id)

describe('parseStudyParams', () => {
  it('por defecto: today, 15 palabras', () => {
    const p = parseStudyParams(new URLSearchParams(''))
    expect(p).toMatchObject({ source: 'today', n: 15, mode: null, topic: null, level: null })
  })
  it('lee tema, nivel, modo y tamaño; ignora valores inválidos', () => {
    expect(parseStudyParams(new URLSearchParams('source=topic&topic=food&n=8&mode=cloze'))).toMatchObject({
      source: 'topic',
      topic: 'food',
      n: 8,
      mode: 'cloze',
    })
    expect(parseStudyParams(new URLSearchParams('source=level&level=Z9&mode=raro&n=-3')).source).toBe('today')
    expect(parseStudyParams(new URLSearchParams('source=topic')).source).toBe('today')
    expect(parseStudyParams(new URLSearchParams('n=9999')).n).toBe(60)
  })
  it('un topic o level suelto actúa como filtro', () => {
    expect(parseStudyParams(new URLSearchParams('topic=food')).source).toBe('topic')
    expect(parseStudyParams(new URLSearchParams('level=B1')).source).toBe('level')
  })
})

describe('selectWords · today', () => {
  const words = ['a', 'b', 'c', 'd', 'e', 'f'].map((id) => word(id))

  it('primero las vencidas (la más atrasada antes) y luego las nuevas', () => {
    const cards = { a: card(5, 1), b: card(9, 4), c: card(2, -3) } // c aún no vence
    const sel = selectWords(input(words, { cards }))
    expect(ids(sel.due)).toEqual(['b', 'a'])
    expect(ids(sel.fresh).sort()).toEqual(['d', 'e', 'f'])
  })

  it('respeta newPerDay y descuenta las ya empezadas hoy', () => {
    const sel = selectWords(input(words, { newPerDay: 4, introducedToday: 3 }))
    expect(sel.fresh).toHaveLength(1)
    expect(selectWords(input(words, { newPerDay: 3, introducedToday: 3 })).fresh).toHaveLength(0)
  })

  it('el tamaño de la sesión manda: vencidas + nuevas ≤ n', () => {
    const many = Array.from({ length: 40 }, (_, i) => word(`w${i}`))
    const sel = selectWords(input(many, { params: params({ n: 6 }), newPerDay: 20 }))
    expect(sel.due.length + sel.fresh.length).toBe(6)
  })

  it('prioriza el nivel del usuario y sus temas', () => {
    const pool = [
      word('a1', { level: 'A1' }),
      word('b1-food', { level: 'B1', topics: ['food'] }),
      word('b1-other', { level: 'B1', topics: ['travel'] }),
      word('a2-food', { level: 'A2', topics: ['food'] }),
    ]
    const sel = selectWords(input(pool, { userLevel: 'B1', topics: ['food'], params: params({ n: 3 }) }))
    expect(ids(sel.fresh)).toEqual(['b1-food', 'b1-other', 'a2-food'])
  })

  it('es estable durante el día (misma sesión al reabrir)', () => {
    const many = Array.from({ length: 50 }, (_, i) => word(`w${i}`))
    const a = selectWords(input(many, { newPerDay: 8 }))
    const b = selectWords(input(many, { newPerDay: 8 }))
    expect(ids(a.fresh)).toEqual(ids(b.fresh))
  })
})

describe('selectWords · otras fuentes', () => {
  const words = [
    word('a', { topics: ['food'], level: 'A1' }),
    word('b', { topics: ['food'], level: 'A2' }),
    word('c', { topics: ['travel'], level: 'A2' }),
  ]
  it('mistakes: solo palabras con fallos, las más falladas primero', () => {
    const sel = selectWords(input(words, { params: params({ source: 'mistakes' }), mistakes: { a: 1, c: 4 }, cards: { a: card(1, 0), c: card(1, 0) } }))
    expect(ids(sel.due)).toEqual(['c', 'a'])
    expect(sel.fresh).toEqual([])
  })
  it('topic filtra por tema e ignora el límite diario', () => {
    const sel = selectWords(input(words, { params: params({ source: 'topic', topic: 'food' }), newPerDay: 0 }))
    expect(ids(sel.fresh).sort()).toEqual(['a', 'b'])
  })
  it('level filtra por nivel', () => {
    const sel = selectWords(input(words, { params: params({ source: 'level', level: 'A2' as Level }) }))
    expect(ids(sel.fresh).sort()).toEqual(['b', 'c'])
  })
  it('topic sin nada pendiente adelanta repasos en vez de quedarse vacío', () => {
    const sel = selectWords(input(words, { params: params({ source: 'topic', topic: 'food' }), cards: { a: card(1, -5), b: card(1, -2) } }))
    expect(ids(sel.due)).toEqual(['b', 'a'])
  })
  it('new: solo palabras nuevas, sin vencidas', () => {
    const sel = selectWords(input(words, { params: params({ source: 'new' }), cards: { a: card(5, 2) } }))
    expect(sel.due).toEqual([])
    expect(ids(sel.fresh).sort()).toEqual(['b', 'c'])
  })
})

describe('countPending / countIntroducedToday', () => {
  const words = ['a', 'b', 'c', 'd'].map((id) => word(id))
  it('cuenta vencidas, sin ver y nuevas disponibles hoy', () => {
    const c = countPending(words, { a: card(5, 1), b: card(1, -4) }, 10, 0, NOW)
    expect(c).toEqual({ due: 1, unseen: 2, newRemaining: 10, newAvailable: 2 })
    expect(countPending(words, {}, 3, 2, NOW).newAvailable).toBe(1)
  })
  it('introducidas hoy: ids guardados + tarjetas con un solo repaso hoy', () => {
    const today = review(undefined, Rating.Good, new Date('2026-03-10T09:00:00'))
    const old = review(undefined, Rating.Good, new Date('2026-03-01T09:00:00'))
    const twice = review(old, Rating.Good, new Date('2026-03-10T09:00:00'))
    const cards = { today, old, twice, stored: today }
    expect(countIntroducedToday(cards, ['stored', 'ghost'], DAY)).toBe(2)
    expect(countIntroducedToday({ old, twice }, [], DAY)).toBe(0)
  })
})

describe('planTasks', () => {
  const words = Array.from({ length: 12 }, (_, i) => word(`w${i}`))
  const base = { canListen: true, seed: 's' }

  it('cada palabra nueva se presenta (flashcard) antes de preguntarla', () => {
    const fresh = words.slice(0, 5)
    const tasks = planTasks({ ...base, selection: { due: [], fresh }, cards: {}, mode: null })
    for (const w of fresh) {
      const intro = tasks.findIndex((t) => t.wordIds[0] === w.id && t.intro)
      const quiz = tasks.findIndex((t) => t.wordIds[0] === w.id && !t.intro)
      expect(intro).toBeGreaterThanOrEqual(0)
      expect(quiz).toBeGreaterThan(intro)
    }
    expect(tasks).toHaveLength(10)
  })

  it('las palabras bien sabidas se escriben; las que se están aprendiendo se eligen', () => {
    const mature = review(review(review(undefined, Rating.Easy, new Date(NOW - 90 * 86_400_000)), Rating.Easy, new Date(NOW - 50 * 86_400_000)), Rating.Easy, new Date(NOW - 20 * 86_400_000))
    expect(pickMode(mature, words[0], 0.1, true)).toBe('type')
    expect(pickMode(card(1, 0, Rating.Again), words[0], 0.1, true)).toBe('choice')
  })

  it('sin frase de ejemplo no se usa cloze', () => {
    const noEx = word('x', { ex: undefined })
    const young = { ...card(10, 0), stability: 8, state: 2 } as StoredCard
    for (let r = 0; r < 1; r += 0.1) expect(pickMode(young, noEx, r, true)).not.toBe('cloze')
    expect(pickMode(young, noEx, 0.1, false)).toBe('type')
  })

  it('con 5+ palabras de "reconocer" se agrupan en una ronda de emparejar', () => {
    const due = words.slice(0, 6)
    const cards = Object.fromEntries(due.map((w) => [w.id, card(3, 1, Rating.Again)]))
    const tasks = planTasks({ ...base, selection: { due, fresh: [] }, cards, mode: null })
    const match = tasks.filter((t) => t.mode === 'match')
    expect(match).toHaveLength(1)
    expect(match[0].wordIds).toHaveLength(5)
    expect(tasks).toHaveLength(2)
  })

  it('mode=match agrupa todo y mode forzado se respeta', () => {
    const due = words.slice(0, 7)
    const cards = Object.fromEntries(due.map((w) => [w.id, card(3, 1)]))
    const m = planTasks({ ...base, selection: { due, fresh: [] }, cards, mode: 'match' })
    expect(m.map((t) => t.wordIds.length)).toEqual([5, 2])
    const t = planTasks({ ...base, selection: { due, fresh: [] }, cards, mode: 'type' })
    expect(t.every((x) => x.mode === 'type')).toBe(true)
  })

  it('claves únicas', () => {
    const tasks = planTasks({ ...base, selection: { due: words.slice(0, 4), fresh: words.slice(4, 9) }, cards: {}, mode: null })
    expect(new Set(tasks.map((t) => t.key)).size).toBe(tasks.length)
  })
})

describe('reinserción tras fallo', () => {
  it('se reintenta hasta 2 veces y luego se deja', () => {
    expect(shouldRetry(1)).toBe(true)
    expect(shouldRetry(2)).toBe(true)
    expect(shouldRetry(3)).toBe(false)
    expect(retryTask('w1', 1)).toMatchObject({ mode: 'choice', retry: true, wordIds: ['w1'] })
  })
})

describe('chunkForMatch', () => {
  it('no junta dos palabras con la misma traducción', () => {
    const ws = [word('a', { es: ['casa'] }), word('b', { es: ['casa'] }), word('c', { es: ['perro'] })]
    const groups = chunkForMatch(ws)
    expect(groups.map((g) => ids(g))).toEqual([['a', 'c'], ['b']])
  })
})

describe('rendimiento con 10.000 palabras', () => {
  it('selecciona y planifica en pocos milisegundos', () => {
    const big = Array.from({ length: 10_000 }, (_, i) => word(`w${i}`, { level: (['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const)[i % 6] }))
    const cards = Object.fromEntries(big.slice(0, 3000).map((w, i) => [w.id, card(5, i % 3 === 0 ? 1 : -3)]))
    const t0 = performance.now()
    const selection = selectWords(input(big, { cards, userLevel: 'B1', params: params({ n: 20 }) }))
    planTasks({ selection, cards, mode: null, canListen: true, seed: 'x' })
    expect(performance.now() - t0).toBeLessThan(400)
  })
})
