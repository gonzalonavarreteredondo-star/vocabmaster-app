import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  addItem,
  addItems,
  approveItem,
  canModerate,
  deleteFolder,
  deleteItem,
  deleteMessage,
  getClass,
  getLeaderboard,
  listItems,
  listMessages,
  moveItem,
  renameFolder,
  sendMessage,
  subscribeToChat,
  type ClassItem,
  type ClassMessage,
  type ClassRow,
  type LeaderRow,
  type NewItem,
} from './classesApi'

const messageOf = (e: unknown): string => (e instanceof Error ? e.message : 'Algo ha fallado.')

type RoomStatus = 'loading' | 'ready' | 'missing' | 'error'

/** La clase, y si puedo moderar (dueño o moderador). */
export const useClassRoom = (classId: string | undefined, userId: string | null) => {
  const [cls, setCls] = useState<ClassRow | null>(null)
  const [status, setStatus] = useState<RoomStatus>('loading')
  const [error, setError] = useState<string | null>(null)
  const [moderator, setModerator] = useState(false)

  useEffect(() => {
    if (!classId || !userId) return
    let cancelled = false
    setStatus('loading')
    Promise.all([getClass(classId), canModerate()])
      .then(([found, mod]) => {
        if (cancelled) return
        setCls(found)
        setModerator(mod)
        setStatus(found ? 'ready' : 'missing')
      })
      .catch((e: unknown) => {
        if (cancelled) return
        setError(messageOf(e))
        setStatus('error')
      })
    return () => {
      cancelled = true
    }
  }, [classId, userId])

  const isOwner = Boolean(cls && userId && cls.owner_id === userId)
  return { cls, status, error, isOwner, canModerate: moderator }
}

const sameFolder = (topic: string, folder: string) => (topic.trim() || 'General') === folder

/** Palabras de la clase con sus acciones. */
export const useClassItems = (classId: string, userId: string) => {
  const [items, setItems] = useState<ClassItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    listItems(classId)
      .then((rows) => !cancelled && setItems(rows))
      .catch((e: unknown) => !cancelled && setError(messageOf(e)))
      .finally(() => !cancelled && setLoading(false))
    return () => {
      cancelled = true
    }
  }, [classId])

  const add = useCallback(
    async (item: NewItem): Promise<ClassItem> => {
      const created = await addItem(classId, userId, item)
      setItems((prev) => [created, ...prev])
      return created
    },
    [classId, userId],
  )

  const addMany = useCallback(
    async (batch: NewItem[]): Promise<ClassItem[]> => {
      const created = await addItems(classId, userId, batch)
      setItems((prev) => [...created, ...prev])
      return created
    },
    [classId, userId],
  )

  const rename = useCallback(
    async (from: string, to: string) => {
      await renameFolder(classId, from, to)
      setItems((prev) => prev.map((i) => (sameFolder(i.topic, from) ? { ...i, topic: to.trim() } : i)))
    },
    [classId],
  )

  const removeFolder = useCallback(
    async (folder: string) => {
      await deleteFolder(classId, folder)
      setItems((prev) => prev.filter((i) => !sameFolder(i.topic, folder)))
    },
    [classId],
  )

  const move = useCallback(async (itemId: string, topic: string) => {
    await moveItem(itemId, topic)
    setItems((prev) => prev.map((i) => (i.id === itemId ? { ...i, topic: topic.trim() } : i)))
  }, [])

  const remove = useCallback(async (itemId: string) => {
    await deleteItem(itemId)
    setItems((prev) => prev.filter((i) => i.id !== itemId))
  }, [])

  const approve = useCallback(async (itemId: string) => {
    await approveItem(itemId)
    setItems((prev) => prev.map((i) => (i.id === itemId ? { ...i, status: 'approved' } : i)))
  }, [])

  return { items, loading, error, add, addMany, rename, removeFolder, move, remove, approve }
}

export const useLeaderboard = (classId: string) => {
  const [rows, setRows] = useState<LeaderRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    getLeaderboard(classId)
      .then((r) => !cancelled && setRows(r))
      .catch((e: unknown) => !cancelled && setError(messageOf(e)))
      .finally(() => !cancelled && setLoading(false))
    return () => {
      cancelled = true
    }
  }, [classId])

  return { rows, loading, error }
}

/** Chat en tiempo real. Si el tiempo real no está activo, mis propios mensajes se añaden igualmente. */
export const useClassChat = (classId: string, userId: string, senderName: string) => {
  const [messages, setMessages] = useState<ClassMessage[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const seen = useRef(new Set<string>())

  const append = useCallback((message: ClassMessage) => {
    if (seen.current.has(message.id)) return
    seen.current.add(message.id)
    setMessages((prev) => [...prev, message])
  }, [])

  useEffect(() => {
    let cancelled = false
    seen.current = new Set()
    const unsubscribe = subscribeToChat(classId, {
      onInsert: append,
      onDelete: (id) => setMessages((prev) => prev.filter((m) => m.id !== id)),
    })
    listMessages(classId)
      .then((rows) => {
        if (cancelled) return
        // Los que llegaron por tiempo real mientras cargaba el historial se conservan.
        setMessages((live) => {
          const merged = [...rows]
          for (const m of live) if (!rows.some((r) => r.id === m.id)) merged.push(m)
          for (const m of merged) seen.current.add(m.id)
          return merged.sort((a, b) => a.created_at.localeCompare(b.created_at))
        })
      })
      .catch((e: unknown) => !cancelled && setError(messageOf(e)))
      .finally(() => !cancelled && setLoading(false))
    return () => {
      cancelled = true
      unsubscribe()
    }
  }, [classId, append])

  const send = useCallback(
    async (content: string) => {
      append(await sendMessage(classId, userId, senderName, content))
    },
    [classId, userId, senderName, append],
  )

  const remove = useCallback(async (messageId: string) => {
    await deleteMessage(messageId)
    setMessages((prev) => prev.filter((m) => m.id !== messageId))
  }, [])

  return useMemo(
    () => ({ messages, loading, error, send, remove }),
    [messages, loading, error, send, remove],
  )
}
