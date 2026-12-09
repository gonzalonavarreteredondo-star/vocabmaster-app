import { createContext, use, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import {
  applyReview,
  awardXpRemote,
  loadLocal,
  mergeCards,
  pullCards,
  pushCards,
  saveLocal,
  todayKey,
  touchStreak,
  visibleStreak,
  type ProgressState,
} from '../lib/progress'
import type { Grade } from '../lib/srs'
import { useAuth } from './auth'

type ProgressApi = {
  progress: ProgressState
  todayXp: number
  streak: number
  /** Registra un repaso de palabra: actualiza FSRS, XP, racha y fallos. */
  recordReview: (wordId: string, grade: Grade, xp: number) => void
  /** XP de ejercicios que no son palabras (gramática, lectura...). */
  addXp: (xp: number) => void
  clearMistake: (wordId: string) => void
  /** false mientras se descarga el progreso de la nube tras iniciar sesión. */
  synced: boolean
}

const ProgressContext = createContext<ProgressApi | null>(null)

export const ProgressProvider = ({ children }: { children: ReactNode }) => {
  const { userId, session, refreshProfile } = useAuth()
  const [progress, setProgress] = useState<ProgressState>(() => loadLocal(userId))
  const [synced, setSynced] = useState(true)
  const pendingXp = useRef(0)
  const progressRef = useRef(progress)
  progressRef.current = progress

  // Cambio de usuario: cargar su progreso local y unirlo con la nube.
  useEffect(() => {
    const local = loadLocal(userId)
    setProgress(local)
    if (!session) {
      setSynced(true)
      return
    }
    setSynced(false)
    let cancelled = false
    pullCards(userId)
      .then((remote) => {
        if (!cancelled) setProgress((p) => ({ ...p, cards: mergeCards(p.cards, remote) }))
      })
      .catch(() => undefined) // sin red: seguimos con el progreso local
      .finally(() => {
        if (!cancelled) setSynced(true)
      })
    return () => {
      cancelled = true
    }
  }, [userId, session])

  useEffect(() => saveLocal(userId, progress), [userId, progress])

  // Subida en lotes cada 8 s y al ocultar la pestaña.
  useEffect(() => {
    if (!session) return
    const flush = async () => {
      const xp = pendingXp.current
      if (xp > 0) {
        pendingXp.current = 0
        if (!(await awardXpRemote(xp))) pendingXp.current += xp
        else void refreshProfile()
      }
      const p = progressRef.current
      if (!p.dirty.length) return
      const done = await pushCards(userId, p).catch(() => [] as string[])
      if (done.length) setProgress((q) => ({ ...q, dirty: q.dirty.filter((id) => !done.includes(id)) }))
    }
    const timer = setInterval(flush, 8000)
    const onHide = () => document.visibilityState === 'hidden' && void flush()
    document.addEventListener('visibilitychange', onHide)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', onHide)
    }
  }, [session, userId, refreshProfile])

  const recordReview = useCallback((wordId: string, grade: Grade, xp: number) => {
    pendingXp.current += xp
    setProgress((p) => applyReview(p, wordId, grade, xp))
  }, [])

  const addXp = useCallback((xp: number) => {
    pendingXp.current += xp
    const today = todayKey()
    setProgress((p) => ({
      ...p,
      totalXp: p.totalXp + xp,
      xpByDay: { ...p.xpByDay, [today]: (p.xpByDay[today] ?? 0) + xp },
      streak: touchStreak(p.streak, today),
    }))
  }, [])

  const clearMistake = useCallback((wordId: string) => {
    setProgress((p) => {
      const { [wordId]: _, ...rest } = p.mistakes
      return { ...p, mistakes: rest }
    })
  }, [])

  const value = useMemo<ProgressApi>(
    () => ({
      progress,
      todayXp: progress.xpByDay[todayKey()] ?? 0,
      streak: visibleStreak(progress.streak),
      recordReview,
      addXp,
      clearMistake,
      synced,
    }),
    [progress, recordReview, addXp, clearMistake, synced],
  )

  return <ProgressContext value={value}>{children}</ProgressContext>
}

export const useProgress = () => {
  const ctx = use(ProgressContext)
  if (!ctx) throw new Error('useProgress fuera de ProgressProvider')
  return ctx
}
