/**
 * Repetición espaciada con FSRS (el algoritmo de Anki moderno).
 * Sustituye a las "ventanas de 3-5 días" de la v1: cada palabra tiene su propia
 * estabilidad y dificultad, y vuelve justo antes de que se te olvide.
 */
import { createEmptyCard, fsrs, Rating, State, type Card, type Grade } from 'ts-fsrs'

export { Rating, State }
export type { Card, Grade }

const scheduler = fsrs({ enable_fuzz: true, request_retention: 0.9, maximum_interval: 365 })

/** Forma guardada en localStorage / Supabase (fechas como milisegundos). */
export type StoredCard = Omit<Card, 'due' | 'last_review'> & { due: number; last_review?: number }

export const toStored = (c: Card): StoredCard => ({
  ...c,
  due: c.due.getTime(),
  last_review: c.last_review ? c.last_review.getTime() : undefined,
})

export const fromStored = (s: StoredCard): Card => ({
  ...s,
  due: new Date(s.due),
  last_review: s.last_review ? new Date(s.last_review) : undefined,
})

export const newCard = (now = new Date()): StoredCard => toStored(createEmptyCard(now))

export const review = (stored: StoredCard | undefined, grade: Grade, now = new Date()): StoredCard => {
  const card = stored ? fromStored(stored) : createEmptyCard(now)
  return toStored(scheduler.next(card, now, grade).card)
}

/**
 * Traduce el resultado de un ejercicio a una nota FSRS.
 * Escribir bien a la primera vale más que acertar un test de 4 opciones.
 */
export const gradeFor = (outcome: 'wrong' | 'typo' | 'correct', difficulty: 'recognize' | 'produce'): Grade => {
  if (outcome === 'wrong') return Rating.Again
  if (outcome === 'typo') return Rating.Hard
  return difficulty === 'produce' ? Rating.Easy : Rating.Good
}

export const isDue = (s: StoredCard, now = Date.now()) => s.due <= now
export const isLearned = (s: StoredCard) => s.state === State.Review && s.stability >= 21
