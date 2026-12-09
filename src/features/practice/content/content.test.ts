import { describe, expect, it } from 'vitest'
import { checkAnswer } from '../../../lib/answer'
import type { ChoiceQuestion } from '../../../types'
import { gradeOpen, parseScript, scriptGapIndexes, scriptWordCount, countWords } from '../logic'
import { GRAMMAR_TOPICS, LISTENING_SCENARIOS, READING_ARTICLES, REPHRASING_BANK } from './index'

const allChoiceQuestions = (): ChoiceQuestion[] => [
  ...GRAMMAR_TOPICS.flatMap((t) => t.questions),
  ...LISTENING_SCENARIOS.flatMap((s) => s.questions),
  ...READING_ARTICLES.flatMap((a) => a.questions),
]

describe('ids', () => {
  it('son únicos en todo el contenido', () => {
    const ids = [
      ...GRAMMAR_TOPICS.map((t) => t.id),
      ...REPHRASING_BANK.map((r) => r.id),
      ...LISTENING_SCENARIOS.map((s) => s.id),
      ...READING_ARTICLES.map((a) => a.id),
      ...allChoiceQuestions().map((q) => q.id),
    ]
    const repeated = ids.filter((id, i) => ids.indexOf(id) !== i)
    expect(repeated).toEqual([])
  })
})

describe('preguntas de opción múltiple', () => {
  it('tienen índices correctos dentro de rango, opciones distintas y explicación', () => {
    for (const q of allChoiceQuestions()) {
      expect(q.options.length, q.id).toBeGreaterThanOrEqual(3)
      expect(new Set(q.options).size, `${q.id}: opciones repetidas`).toBe(q.options.length)
      expect(q.correct.length, q.id).toBeGreaterThan(0)
      for (const i of q.correct) {
        expect(Number.isInteger(i) && i >= 0 && i < q.options.length, `${q.id}: índice ${i}`).toBe(true)
      }
      expect(q.explain?.length ?? 0, `${q.id}: falta explicación`).toBeGreaterThan(10)
    }
  })
})

describe('gramática', () => {
  it('hay al menos 14 temas de A1 a C1 con 8 preguntas cada uno', () => {
    expect(GRAMMAR_TOPICS.length).toBeGreaterThanOrEqual(14)
    for (const t of GRAMMAR_TOPICS) {
      expect(t.questions, t.id).toHaveLength(8)
      expect(t.notes.length, t.id).toBeGreaterThan(80)
    }
    const levels = new Set(GRAMMAR_TOPICS.map((t) => t.level))
    for (const l of ['A1', 'A2', 'B1', 'B2', 'C1'] as const) expect(levels.has(l), l).toBe(true)
  })
})

describe('rephrasing', () => {
  it('hay al menos 40 ítems B1-C2', () => {
    expect(REPHRASING_BANK.length).toBeGreaterThanOrEqual(40)
    for (const r of REPHRASING_BANK) expect(['B1', 'B2', 'C1', 'C2'], r.id).toContain(r.level)
  })

  it('cada ítem tiene un hueco, respuestas aceptadas y todas se corrigen como válidas', () => {
    for (const r of REPHRASING_BANK) {
      expect(r.gapped.split('___').length, `${r.id}: debe haber un solo hueco`).toBe(2)
      expect(r.answer.accept.length, `${r.id}: accept vacío`).toBeGreaterThan(0)
      for (const a of r.answer.accept) {
        // checkAnswer separa alternativas por ; / | y ", ": una respuesta con esos signos no se podría escribir.
        expect(a, `${r.id}: "${a}" contiene separadores`).not.toMatch(/[;/|]|,\s/)
        expect(gradeOpen(a, r.answer.accept), `${r.id}: "${a}"`).toBe('correct')
      }
      if (r.kind === 'keyword') expect(r.keyword, r.id).toBeTruthy()
      expect(r.explain?.length ?? 0, r.id).toBeGreaterThan(10)
    }
  })

  it('acepta contracciones y variantes, y no da por buena una forma gramatical distinta', () => {
    const item = REPHRASING_BANK.find((r) => r.id === 'rp-b2-12')!
    expect(gradeOpen('should not have lent', item.answer.accept)).toBe('correct')
    expect(gradeOpen("shouldn't have lent", item.answer.accept)).toBe('correct')
    expect(gradeOpen('should have lent', item.answer.accept)).toBe('wrong')
    const perfect = REPHRASING_BANK.find((r) => r.id === 'rp-b1-07')!
    expect(gradeOpen('has been learning', perfect.answer.accept)).toBe('correct')
    expect(gradeOpen('had been learning', perfect.answer.accept)).toBe('wrong')
  })
})

describe('listening', () => {
  it('hay al menos 10 escenarios A1-C1 con 3 preguntas', () => {
    expect(LISTENING_SCENARIOS.length).toBeGreaterThanOrEqual(10)
    const levels = new Set(LISTENING_SCENARIOS.map((s) => s.level))
    for (const l of ['A1', 'A2', 'B1', 'B2', 'C1'] as const) expect(levels.has(l), l).toBe(true)
    for (const s of LISTENING_SCENARIOS) expect(s.questions, s.id).toHaveLength(3)
  })

  it('los guiones tienen entre 80 y 180 palabras', () => {
    for (const s of LISTENING_SCENARIOS) {
      const words = scriptWordCount(s.script)
      expect(words, `${s.id}: ${words} palabras`).toBeGreaterThanOrEqual(80)
      expect(words, `${s.id}: ${words} palabras`).toBeLessThanOrEqual(180)
    }
  })

  it('cada hueco del guion existe, no se repite y acepta lo que se oye', () => {
    for (const s of LISTENING_SCENARIOS) {
      const inScript = scriptGapIndexes(s.script).sort()
      const declared = s.gaps.map((g) => g.index).sort()
      expect(inScript, `${s.id}: huecos del guion`).toEqual(declared)
      expect(new Set(declared).size, `${s.id}: huecos repetidos`).toBe(declared.length)
      const spoken = new Map(
        parseScript(s.script)
          .flatMap((sentence) => sentence.parts)
          .flatMap((p) => (p.type === 'gap' ? [[p.index, p.spoken] as const] : [])),
      )
      for (const g of s.gaps) {
        expect(g.answer.accept.length, `${s.id}: hueco ${g.index} sin respuestas`).toBeGreaterThan(0)
        expect(checkAnswer(spoken.get(g.index) ?? '', g.answer.accept), `${s.id}: hueco ${g.index}`).toBe('correct')
        for (const a of g.answer.accept) expect(a, s.id).not.toMatch(/[;/|]|,\s/)
      }
    }
  })

  it('los huecos con números aceptan cifra y letra', () => {
    const cafe = LISTENING_SCENARIOS.find((s) => s.id === 'li-cafe')!
    const price = cafe.gaps.find((g) => g.index === 1)!
    expect(checkAnswer('8', price.answer.accept)).toBe('correct')
    expect(checkAnswer('eight', price.answer.accept)).toBe('correct')
  })

  it('divide el guion en frases', () => {
    const cafe = LISTENING_SCENARIOS.find((s) => s.id === 'li-cafe')!
    const sentences = parseScript(cafe.script)
    expect(sentences.length).toBeGreaterThan(8)
    expect(sentences[0].speaker).toBe('Waiter')
    expect(sentences.every((s) => !s.spoken.includes('[['))).toBe(true)
  })
})

describe('lectura', () => {
  it('hay al menos 10 textos A1-C1 de 150 a 350 palabras con 4 preguntas', () => {
    expect(READING_ARTICLES.length).toBeGreaterThanOrEqual(10)
    const levels = new Set(READING_ARTICLES.map((a) => a.level))
    for (const l of ['A1', 'A2', 'B1', 'B2', 'C1'] as const) expect(levels.has(l), l).toBe(true)
    for (const a of READING_ARTICLES) {
      const words = countWords(a.body)
      expect(words, `${a.id}: ${words} palabras`).toBeGreaterThanOrEqual(150)
      expect(words, `${a.id}: ${words} palabras`).toBeLessThanOrEqual(350)
      expect(a.questions, a.id).toHaveLength(4)
    }
  })
})
