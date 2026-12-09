/** Datos de Práctica que viven en localStorage: ejercicios fallados e historial de exámenes. */
import { useSyncExternalStore } from 'react'
import type { Level } from '../../types'

export const MISTAKES_KEY = 'spiki:v1:practice-mistakes'
export const EXAMS_KEY = 'spiki:v1:practice-exams'

const MAX_MISTAKES = 200
const MAX_EXAMS = 30

/** Un almacén mínimo con caché y suscripciones, para usarlo con useSyncExternalStore. */
const createStore = <T>(key: string, fallback: T, valid: (v: unknown) => v is T) => {
  const listeners = new Set<() => void>()
  let cache: T | null = null

  const read = (): T => {
    if (cache) return cache
    try {
      const parsed: unknown = JSON.parse(localStorage.getItem(key) ?? 'null')
      cache = valid(parsed) ? parsed : fallback
    } catch {
      cache = fallback
    }
    return cache
  }
  const write = (value: T) => {
    cache = value
    try {
      localStorage.setItem(key, JSON.stringify(value))
    } catch {
      // Sin espacio o modo privado: se mantiene en memoria durante la sesión.
    }
    listeners.forEach((l) => l())
  }
  const subscribe = (l: () => void) => {
    listeners.add(l)
    return () => listeners.delete(l)
  }
  return { read, write, subscribe }
}

const isStringArray = (v: unknown): v is string[] => Array.isArray(v) && v.every((x) => typeof x === 'string')

const mistakesStore = createStore<string[]>(MISTAKES_KEY, [], isStringArray)

export const addMistake = (id: string) => {
  const current = mistakesStore.read()
  if (current.includes(id)) return
  mistakesStore.write([...current, id].slice(-MAX_MISTAKES))
}

export const removeMistake = (id: string) => {
  const current = mistakesStore.read()
  if (current.includes(id)) mistakesStore.write(current.filter((m) => m !== id))
}

export const useMistakeIds = (): string[] => useSyncExternalStore(mistakesStore.subscribe, mistakesStore.read)

export type ExamRecord = {
  date: string
  level: Level
  total: number
  correct: number
  /** Nota sobre 10, con un decimal. */
  score: number
}

const isExamList = (v: unknown): v is ExamRecord[] =>
  Array.isArray(v) &&
  v.every(
    (x) =>
      typeof x === 'object' &&
      x !== null &&
      typeof (x as ExamRecord).date === 'string' &&
      typeof (x as ExamRecord).score === 'number' &&
      typeof (x as ExamRecord).total === 'number' &&
      typeof (x as ExamRecord).correct === 'number',
  )

const examsStore = createStore<ExamRecord[]>(EXAMS_KEY, [], isExamList)

export const saveExam = (record: ExamRecord) => examsStore.write([record, ...examsStore.read()].slice(0, MAX_EXAMS))

export const useExamHistory = (): ExamRecord[] => useSyncExternalStore(examsStore.subscribe, examsStore.read)
