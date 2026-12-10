/**
 * Progreso del usuario: local primero (funciona sin conexión) y sincronizado con Supabase.
 * - Las tarjetas FSRS se guardan en localStorage y se suben en lotes a `srs_cards`.
 * - Los XP se suman en el servidor con la función `award_xp` (el navegador ya no puede inventárselos).
 */
import { supabase } from './supabase'
import { review, type Grade, type StoredCard } from './srs'

export type DayKey = string // "2026-12-06"

export type ProgressState = {
  cards: Record<string, StoredCard>
  xpByDay: Record<DayKey, number>
  totalXp: number
  streak: { current: number; best: number; lastDay: DayKey | null; freezes: number }
  mistakes: Record<string, number>
  dirty: string[]
}

export const todayKey = (d = new Date()): DayKey => {
  const z = new Date(d.getTime() - d.getTimezoneOffset() * 60_000)
  return z.toISOString().slice(0, 10)
}

const daysBetween = (a: DayKey, b: DayKey) =>
  Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000)

export const emptyProgress = (): ProgressState => ({
  cards: {},
  xpByDay: {},
  totalXp: 0,
  streak: { current: 0, best: 0, lastDay: null, freezes: 0 },
  mistakes: {},
  dirty: [],
})

const storageKey = (userId: string) => `spiki:v1:progress:${userId}`

export const loadLocal = (userId: string): ProgressState => {
  try {
    const raw = localStorage.getItem(storageKey(userId))
    return raw ? { ...emptyProgress(), ...JSON.parse(raw) } : emptyProgress()
  } catch {
    return emptyProgress()
  }
}

export const saveLocal = (userId: string, p: ProgressState) => {
  localStorage.setItem(storageKey(userId), JSON.stringify(p))
}

/** Racha de días de verdad: sube al estudiar un día nuevo, se rompe si pasa un día entero sin estudiar. */
export const touchStreak = (s: ProgressState['streak'], today = todayKey()): ProgressState['streak'] => {
  if (s.lastDay === today) return s
  const gap = s.lastDay ? daysBetween(s.lastDay, today) : Infinity
  let current = 1
  let freezes = s.freezes
  if (gap === 1) current = s.current + 1
  else if (gap === 2 && freezes > 0) {
    current = s.current + 1
    freezes -= 1
  }
  return { current, best: Math.max(s.best, current), lastDay: today, freezes }
}

/** Racha que se muestra: si ayer no se estudió (y no hay protector), ya está rota. */
export const visibleStreak = (s: ProgressState['streak'], today = todayKey()) => {
  if (!s.lastDay) return 0
  const gap = daysBetween(s.lastDay, today)
  return gap <= 1 || (gap === 2 && s.freezes > 0) ? s.current : 0
}

/** Palabras del banco con fallos. Las de clase (`class-…`) no están en el banco y no se pueden listar. */
export const failedWordIds = (p: ProgressState) => Object.keys(p.mistakes).filter((id) => !id.startsWith('class-'))

export const applyReview = (p: ProgressState, wordId: string, grade: Grade, xp: number): ProgressState => {
  const today = todayKey()
  const failed = grade === 1
  return {
    ...p,
    cards: { ...p.cards, [wordId]: review(p.cards[wordId], grade) },
    xpByDay: { ...p.xpByDay, [today]: (p.xpByDay[today] ?? 0) + xp },
    totalXp: p.totalXp + xp,
    streak: touchStreak(p.streak, today),
    mistakes: failed
      ? { ...p.mistakes, [wordId]: (p.mistakes[wordId] ?? 0) + 1 }
      : p.mistakes,
    dirty: p.dirty.includes(wordId) ? p.dirty : [...p.dirty, wordId],
  }
}

/** Sube las tarjetas cambiadas. Devuelve los ids que se han subido bien. */
export const pushCards = async (userId: string, p: ProgressState): Promise<string[]> => {
  if (!p.dirty.length) return []
  const rows = p.dirty
    .filter((id) => p.cards[id])
    .map((id) => ({ user_id: userId, word_id: id, card: p.cards[id], fails: p.mistakes[id] ?? 0 }))
  const { error } = await supabase.from('srs_cards').upsert(rows, { onConflict: 'user_id,word_id' })
  return error ? [] : p.dirty
}

export const pullCards = async (userId: string): Promise<Record<string, StoredCard>> => {
  const out: Record<string, StoredCard> = {}
  const pageSize = 1000
  for (let from = 0; ; from += pageSize) {
    const { data, error } = await supabase
      .from('srs_cards')
      .select('word_id, card')
      .eq('user_id', userId)
      .range(from, from + pageSize - 1)
    if (error || !data) break
    for (const r of data) out[r.word_id as string] = r.card as StoredCard
    if (data.length < pageSize) break
  }
  return out
}

/** Une local y nube quedándose, por palabra, con la tarjeta repasada más recientemente. */
export const mergeCards = (local: Record<string, StoredCard>, remote: Record<string, StoredCard>) => {
  const merged = { ...remote }
  for (const [id, c] of Object.entries(local)) {
    const r = remote[id]
    if (!r || (c.last_review ?? 0) >= (r.last_review ?? 0)) merged[id] = c
  }
  return merged
}

export const awardXpRemote = async (amount: number) => {
  const { data, error } = await supabase.rpc('award_xp', { p_amount: amount })
  return error ? null : (data as { xp: number; streak: number } | null)
}
