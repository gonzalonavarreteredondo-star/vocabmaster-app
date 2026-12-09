import { LEVELS } from '../../config'
import type { ChoiceQuestion, Level } from '../../types'

export type PlacementQuestion = ChoiceQuestion & { level: Level }

/** 8 preguntas de A1 a C1. Cuando hay varias respuestas válidas, `correct` las incluye todas. */
export const PLACEMENT: PlacementQuestion[] = [
  { id: 'p1', level: 'A1', prompt: 'She ___ a teacher.', options: ['am', 'is', 'are', 'be'], correct: [1] },
  {
    id: 'p2',
    level: 'A1',
    prompt: 'A person who cooks food in a restaurant is a ___.',
    options: ['chef', 'cook', 'waiter', 'driver'],
    correct: [0, 1],
  },
  { id: 'p3', level: 'A2', prompt: 'We ___ to the cinema yesterday.', options: ['goed', 'went', 'go', 'gone'], correct: [1] },
  {
    id: 'p4',
    level: 'A2',
    prompt: 'The opposite of “cheap” is ___.',
    options: ['expensive', 'small', 'slow', 'difficult'],
    correct: [0],
  },
  {
    id: 'p5',
    level: 'B1',
    prompt: 'If it rains tomorrow, we ___ at home.',
    options: ['will stay', 'would stay', 'stayed', 'are going to stay'],
    correct: [0, 3],
  },
  { id: 'p6', level: 'B1', prompt: 'I have lived in this city ___ 2019.', options: ['for', 'since', 'during', 'from'], correct: [1] },
  {
    id: 'p7',
    level: 'B2',
    prompt: 'The company decided to ___ the meeting until next week.',
    options: ['postpone', 'put off', 'put out', 'prevent'],
    correct: [0, 1],
  },
  {
    id: 'p8',
    level: 'C1',
    prompt: 'Hardly ___ the house when it started to rain.',
    options: ['had we left', 'we had left', 'did we leave', 'we left'],
    correct: [0],
  },
]

/**
 * Nivel propuesto: el más alto en el que se acierta al menos la mitad de las preguntas
 * de ese nivel, siempre que se hayan superado también los anteriores.
 */
export const placeLevel = (questions: PlacementQuestion[], right: boolean[]): Level => {
  let placed: Level = 'A1'
  for (const level of LEVELS) {
    const idx = questions.map((q, i) => (q.level === level ? i : -1)).filter((i) => i >= 0)
    if (!idx.length) break
    const hits = idx.filter((i) => right[i]).length
    if (hits / idx.length < 0.5) break
    placed = level
  }
  return placed
}

export const isRight = (q: ChoiceQuestion, picked: number) => q.correct.includes(picked)

/** Marca local de bienvenida completada (para quien usa la app sin cuenta). */
export const ONBOARDED_KEY = 'spiki:v1:onboarded'
