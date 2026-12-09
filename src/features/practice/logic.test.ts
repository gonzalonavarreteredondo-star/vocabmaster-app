import { describe, expect, it } from 'vitest'
import type { Word } from '../../types'
import { buildExam, buildWordIndex, examQuestionId, findWord, formatScore, scoreOver10, shuffle, stepById } from './logic'

const word = (id: string, en: string, es: string, pos = 'noun'): Word => ({
  id,
  en,
  es: [es],
  pos,
  level: 'A1',
  topics: [],
})

const WORDS: Word[] = [
  word('1', 'house', 'casa'),
  word('2', 'dog', 'perro'),
  word('3', 'table', 'mesa'),
  word('4', 'book', 'libro'),
  word('5', 'tree', 'árbol'),
  word('6', 'car', 'coche'),
  word('7', 'run', 'correr', 'verb'),
  word('8', 'try', 'intentar', 'verb'),
]

describe('examen', () => {
  it('construye el número pedido de preguntas distintas y con respuesta correcta válida', () => {
    for (const size of [5, 10, 20]) {
      const exam = buildExam(size, 'B2', WORDS)
      expect(exam).toHaveLength(size)
      const ids = exam.map(examQuestionId)
      expect(new Set(ids).size).toBe(size)
      for (const e of exam) {
        if (e.kind === 'rephrasing') continue
        expect(e.q.options.length).toBeGreaterThanOrEqual(3)
        for (const i of e.q.correct) expect(i).toBeLessThan(e.q.options.length)
      }
    }
  })

  it('en A1 no hay rephrasing y el examen sigue completo', () => {
    const exam = buildExam(10, 'A1', WORDS)
    expect(exam).toHaveLength(10)
    expect(exam.some((e) => e.kind === 'rephrasing')).toBe(false)
  })

  it('sin banco de palabras se completa con gramática', () => {
    expect(buildExam(10, 'B1', [])).toHaveLength(10)
  })

  it('calcula la nota sobre 10', () => {
    expect(scoreOver10(15, 20)).toBe(7.5)
    expect(scoreOver10(0, 0)).toBe(0)
    expect(formatScore(7.5)).toBe('7,5')
    expect(formatScore(10)).toBe('10,0')
  })
})

describe('lectura: traducción al tocar', () => {
  const index = buildWordIndex(WORDS)
  it('encuentra la palabra aunque tenga mayúsculas, puntuación o plural', () => {
    expect(findWord(index, 'House,')?.es[0]).toBe('casa')
    expect(findWord(index, 'dogs')?.es[0]).toBe('perro')
    expect(findWord(index, 'trees')?.es[0]).toBe('árbol')
    expect(findWord(index, 'tries')?.es[0]).toBe('intentar')
    expect(findWord(index, 'running')?.es[0]).toBe('correr')
    const both = buildWordIndex([word('n', 'check', 'revisión'), word('v', 'check', 'comprobar', 'verb')])
    expect(findWord(both, 'checking')?.es[0]).toBe('comprobar')
    expect(findWord(both, 'check')?.es[0]).toBe('revisión')
  })
  it('devuelve undefined si no está en el banco', () => {
    expect(findWord(index, 'nostalgia')).toBeUndefined()
  })
})

describe('utilidades', () => {
  it('shuffle conserva los elementos', () => {
    const items = [1, 2, 3, 4, 5]
    expect(shuffle(items).sort()).toEqual(items)
  })
  it('stepById encuentra ejercicios de cualquier sección', () => {
    expect(stepById('gr-present-1')?.kind).toBe('choice')
    expect(stepById('rp-b1-01')?.kind).toBe('open')
    expect(stepById('li-cafe-q1')?.kind).toBe('choice')
    expect(stepById('re-market-q1')?.kind).toBe('choice')
    expect(stepById('no-existe')).toBeUndefined()
  })
})
