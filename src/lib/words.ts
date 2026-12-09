/**
 * Banco de palabras: archivos estáticos por nivel en /words/<NIVEL>.json,
 * servidos desde la CDN de Vercel y guardados en caché por el service worker.
 * No viven en Supabase: así la base de datos solo guarda progreso y el plan gratuito sobra.
 */
import { LEVELS } from '../config'
import type { Level, Word } from '../types'

export type WordIndex = {
  version: string
  total: number
  levels: Record<Level, number>
  topics: { id: string; es: string; emoji: string; count: number }[]
  credits: string[]
}

const cache = new Map<Level, Promise<Word[]>>()
let indexPromise: Promise<WordIndex> | null = null

const getJson = async <T,>(url: string): Promise<T> => {
  const r = await fetch(url)
  if (!r.ok) throw new Error(`HTTP ${r.status} en ${url}`)
  return r.json() as Promise<T>
}

export const loadIndex = () => {
  // Si falla (sin red), se olvida la promesa para poder reintentar.
  indexPromise ??= getJson<WordIndex>('/words/index.json').catch((e) => {
    indexPromise = null
    throw e
  })
  return indexPromise
}

export const loadLevel = (level: Level): Promise<Word[]> => {
  let p = cache.get(level)
  if (!p) {
    p = getJson<Word[]>(`/words/${level}.json`).catch((e) => {
      cache.delete(level)
      throw e
    })
    cache.set(level, p)
  }
  return p
}

/** Carga el nivel del usuario y todos los inferiores (A1..nivel). */
export const loadUpTo = async (level: Level): Promise<Word[]> => {
  const upto = LEVELS.slice(0, LEVELS.indexOf(level) + 1)
  return (await Promise.all(upto.map(loadLevel))).flat()
}

export const loadAll = async () => (await Promise.all(LEVELS.map(loadLevel))).flat()

const POS_ES: Record<string, string> = {
  noun: 'sustantivo',
  adjective: 'adjetivo',
  verb: 'verbo',
  adverb: 'adverbio',
  pronoun: 'pronombre',
  preposition: 'preposición',
  determiner: 'determinante',
  conjunction: 'conjunción',
  number: 'número',
  'modal auxiliary': 'verbo modal',
  interjection: 'interjección',
  'be-verb': 'verbo',
  'do-verb': 'verbo',
  'have-verb': 'verbo',
  'infinitive-to': 'partícula',
}

/** Categoría gramatical en español, para enseñarla en pantalla. */
export const posLabel = (pos: string): string => POS_ES[pos] ?? pos
