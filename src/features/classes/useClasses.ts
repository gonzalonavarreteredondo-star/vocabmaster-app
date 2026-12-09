import { useCallback, useEffect, useState } from 'react'
import {
  createClass,
  joinClassByCode,
  listMyClasses,
  type ClassRow,
  type ClassWithMeta,
} from './classesApi'

const messageOf = (e: unknown): string => (e instanceof Error ? e.message : 'Algo ha fallado.')

/** Mis clases (creadas y unidas) y las acciones de crear / unirse. `userId` es null sin sesión. */
export const useClasses = (userId: string | null) => {
  const [classes, setClasses] = useState<ClassWithMeta[]>([])
  const [loading, setLoading] = useState(Boolean(userId))
  const [error, setError] = useState<string | null>(null)

  const reload = useCallback(async () => {
    if (!userId) return
    try {
      setClasses(await listMyClasses(userId))
      setError(null)
    } catch (e) {
      setError(messageOf(e))
    } finally {
      setLoading(false)
    }
  }, [userId])

  useEffect(() => {
    void reload()
  }, [reload])

  const create = useCallback(
    async (name: string, description: string): Promise<ClassRow> => {
      if (!userId) throw new Error('Necesitas una cuenta para crear una clase.')
      const created = await createClass(userId, name, description)
      await reload()
      return created
    },
    [userId, reload],
  )

  const join = useCallback(
    async (code: string): Promise<ClassRow> => {
      const found = await joinClassByCode(code)
      if (!found) throw new Error('No existe ninguna clase con ese código. Revísalo e inténtalo de nuevo.')
      await reload()
      return found
    },
    [reload],
  )

  return { classes, loading, error, create, join, reload }
}
