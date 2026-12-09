/**
 * Cuenta las palabras nuevas que ya has empezado hoy, para respetar `settings.newPerDay`.
 * Fuente 1: los ids que esta pantalla apunta en localStorage al estrenar una palabra.
 * Fuente 2: tarjetas con un único repaso, hecho hoy (cubre lo estudiado en otro dispositivo).
 */
import { todayKey, type DayKey } from '../../lib/progress'
import type { StoredCard } from '../../lib/srs'

type Stored = { day: DayKey; ids: string[] }

const storageKey = (userId: string) => `spiki:v1:introduced:${userId}`

export const readIntroducedIds = (userId: string, day: DayKey = todayKey()): string[] => {
  try {
    const raw = localStorage.getItem(storageKey(userId))
    const parsed = raw ? (JSON.parse(raw) as Stored) : null
    return parsed && parsed.day === day && Array.isArray(parsed.ids) ? parsed.ids : []
  } catch {
    return []
  }
}

export const markIntroduced = (userId: string, wordId: string, day: DayKey = todayKey()) => {
  try {
    const ids = readIntroducedIds(userId, day)
    if (ids.includes(wordId)) return
    localStorage.setItem(storageKey(userId), JSON.stringify({ day, ids: [...ids, wordId] } satisfies Stored))
  } catch {
    // Sin almacenamiento: nos quedamos con la estimación por tarjetas.
  }
}

const dayBounds = (day: DayKey): [number, number] => {
  const [y, m, d] = day.split('-').map(Number)
  return [new Date(y, m - 1, d).getTime(), new Date(y, m - 1, d + 1).getTime()]
}

export const countIntroducedToday = (
  cards: Record<string, StoredCard>,
  storedIds: readonly string[],
  day: DayKey = todayKey(),
): number => {
  const [start, end] = dayBounds(day)
  const ids = new Set(storedIds.filter((id) => cards[id]))
  for (const [id, c] of Object.entries(cards)) {
    if (c.reps === 1 && c.last_review !== undefined && c.last_review >= start && c.last_review < end) ids.add(id)
  }
  return ids.size
}
