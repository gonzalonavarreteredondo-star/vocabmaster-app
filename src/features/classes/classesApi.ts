import { supabase } from '../../lib/supabase'

/* Capa de datos de Clases. Todas las funciones lanzan `Error` con mensaje ya en español.
   Los permisos reales los decide Supabase (RLS); aquí solo traducimos y tipamos. */

export type ClassRow = {
  id: string
  code: string
  name: string
  description: string
  owner_id: string
  created_at: string
}

export type ClassWithMeta = ClassRow & { memberCount: number }

export type ItemStatus = 'approved' | 'pending'

export type ClassItem = {
  id: string
  class_id: string
  topic: string
  term: string
  definition: string
  pos: string
  example: string
  created_by: string
  created_at: string
  status: ItemStatus
  flag_reason: string | null
}

export type ClassMessage = {
  id: string
  class_id: string
  user_id: string
  sender_name: string
  content: string
  created_at: string
}

export type LeaderRow = {
  user_id: string
  display_name: string
  xp: number
  week_xp: number
}

export type NewItem = {
  term: string
  definition: string
  pos: string
  example: string
  topic: string
}

export const MESSAGE_MAX = 1000
export const CODE_LENGTH = 7
export const NAME_MAX = 80
export const DESCRIPTION_MAX = 300

/** Sin I, O, 0 ni 1: no se confunden al dictar el código. */
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const MAX_CODE_ATTEMPTS = 6
const ITEM_COLUMNS =
  'id, class_id, topic, term, definition, pos, example, created_by, created_at, status, flag_reason'
const CLASS_COLUMNS = 'id, code, name, description, owner_id, created_at'
const CHAT_HISTORY = 100

type DbError = { code?: string; message?: string } | null

const translateError = (error: NonNullable<DbError>): string => {
  const message = (error.message ?? '').toLowerCase()
  if (message.includes('failed to fetch') || message.includes('network')) {
    return 'Parece que no hay conexión. Revisa internet e inténtalo de nuevo.'
  }
  if (message.includes('jwt') || error.code === 'PGRST301') {
    return 'Tu sesión ha caducado. Vuelve a entrar para seguir.'
  }
  switch (error.code) {
    case '23505':
      return 'Eso ya existe.'
    case '23514':
      return 'Alguno de los textos es demasiado largo o está vacío.'
    case '23503':
      return 'Esa clase ya no existe.'
    case '42501':
      return 'No tienes permiso para hacer eso.'
    default:
      return message.includes('row-level security')
        ? 'No tienes permiso para hacer eso.'
        : 'Algo ha fallado. Inténtalo de nuevo en un momento.'
  }
}

const fail = (error: NonNullable<DbError>): never => {
  throw new Error(translateError(error))
}

const randomCode = (): string => {
  const bytes = crypto.getRandomValues(new Uint8Array(CODE_LENGTH))
  return Array.from(bytes, (b) => CODE_ALPHABET[b % CODE_ALPHABET.length]).join('')
}

/** Mayúsculas y solo letras/números, para el campo de código. */
export const normalizeCode = (raw: string): string =>
  raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, CODE_LENGTH)

/* ---------- Clases ---------- */

const withMemberCounts = async (rows: ClassRow[]): Promise<ClassWithMeta[]> => {
  if (rows.length === 0) return []
  const { data, error } = await supabase
    .from('class_members')
    .select('class_id')
    .in('class_id', rows.map((c) => c.id))
  if (error) return fail(error)
  const counts = new Map<string, number>()
  for (const m of (data ?? []) as { class_id: string }[]) {
    counts.set(m.class_id, (counts.get(m.class_id) ?? 0) + 1)
  }
  return rows.map((c) => ({ ...c, memberCount: counts.get(c.id) ?? 0 }))
}

/** Las clases que creo y en las que estoy. */
export const listMyClasses = async (userId: string): Promise<ClassWithMeta[]> => {
  const [owned, memberships] = await Promise.all([
    supabase.from('classes').select(CLASS_COLUMNS).eq('owner_id', userId),
    supabase.from('class_members').select('class_id').eq('user_id', userId),
  ])
  if (owned.error) return fail(owned.error)
  if (memberships.error) return fail(memberships.error)

  const byId = new Map<string, ClassRow>()
  for (const c of (owned.data ?? []) as ClassRow[]) byId.set(c.id, c)

  const missing = ((memberships.data ?? []) as { class_id: string }[])
    .map((m) => m.class_id)
    .filter((id) => !byId.has(id))
  if (missing.length > 0) {
    const { data, error } = await supabase.from('classes').select(CLASS_COLUMNS).in('id', missing)
    if (error) return fail(error)
    for (const c of (data ?? []) as ClassRow[]) byId.set(c.id, c)
  }

  const rows = [...byId.values()].sort((a, b) => b.created_at.localeCompare(a.created_at))
  return withMemberCounts(rows)
}

export const getClass = async (classId: string): Promise<ClassRow | null> => {
  const { data, error } = await supabase
    .from('classes')
    .select(CLASS_COLUMNS)
    .eq('id', classId)
    .maybeSingle()
  if (error) return fail(error)
  return (data as ClassRow | null) ?? null
}

export const createClass = async (
  userId: string,
  name: string,
  description: string,
): Promise<ClassRow> => {
  for (let attempt = 0; attempt < MAX_CODE_ATTEMPTS; attempt++) {
    const { data, error } = await supabase
      .from('classes')
      .insert({ code: randomCode(), name: name.trim(), description: description.trim(), owner_id: userId })
      .select(CLASS_COLUMNS)
      .single()
    if (error?.code === '23505') continue // el código ya existe: probamos otro
    if (error) return fail(error)
    const created = data as ClassRow
    // El dueño también es miembro (así ve el chat, las palabras y sale en el ranking).
    const joined = await supabase.from('class_members').insert({ class_id: created.id, user_id: userId })
    if (joined.error && joined.error.code !== '23505') return fail(joined.error)
    return created
  }
  throw new Error('No hemos conseguido un código libre. Inténtalo otra vez.')
}

/** Devuelve la clase, o null si ningún código coincide. */
export const joinClassByCode = async (code: string): Promise<ClassRow | null> => {
  const { data, error } = await supabase.rpc('join_class_by_code', { p_code: normalizeCode(code) })
  if (error) return fail(error)
  const rows = (data ?? []) as ClassRow[]
  return rows[0] ?? null
}

export const leaveClass = async (classId: string, userId: string): Promise<void> => {
  const { error } = await supabase
    .from('class_members')
    .delete()
    .eq('class_id', classId)
    .eq('user_id', userId)
  if (error) fail(error)
}

export const deleteClass = async (classId: string): Promise<void> => {
  const { data, error } = await supabase.from('classes').delete().eq('id', classId).select('id')
  if (error) return fail(error)
  if (!data || data.length === 0) throw new Error('No tienes permiso para borrar esta clase.')
}

export const canModerate = async (): Promise<boolean> => {
  const { data, error } = await supabase.rpc('can_moderate')
  if (error) return false
  return data === true
}

/* ---------- Ranking ---------- */

export const getLeaderboard = async (classId: string): Promise<LeaderRow[]> => {
  const { data, error } = await supabase.rpc('class_leaderboard', { p_class: classId })
  if (error) return fail(error)
  return ((data ?? []) as LeaderRow[]).map((r) => ({
    ...r,
    xp: Number(r.xp) || 0,
    week_xp: Number(r.week_xp) || 0,
  }))
}

/* ---------- Palabras ---------- */

export const listItems = async (classId: string): Promise<ClassItem[]> => {
  const { data, error } = await supabase
    .from('class_items')
    .select(ITEM_COLUMNS)
    .eq('class_id', classId)
    .order('created_at', { ascending: false })
  if (error) return fail(error)
  return (data ?? []) as ClassItem[]
}

/** El servidor decide si queda aprobada o pendiente (trigger de moderación). */
export const addItem = async (classId: string, userId: string, item: NewItem): Promise<ClassItem> => {
  const { data, error } = await supabase
    .from('class_items')
    .insert({
      class_id: classId,
      created_by: userId,
      term: item.term.trim(),
      definition: item.definition.trim(),
      pos: item.pos,
      example: item.example.trim(),
      topic: item.topic.trim(),
    })
    .select(ITEM_COLUMNS)
    .single()
  if (error) return fail(error)
  return data as ClassItem
}

/** Varias palabras en una sola petición. La moderación se aplica igual, fila a fila. */
export const addItems = async (classId: string, userId: string, items: NewItem[]): Promise<ClassItem[]> => {
  if (items.length === 0) return []
  const { data, error } = await supabase
    .from('class_items')
    .insert(
      items.map((item) => ({
        class_id: classId,
        created_by: userId,
        term: item.term.trim(),
        definition: item.definition.trim(),
        pos: item.pos,
        example: item.example.trim(),
        topic: item.topic.trim(),
      })),
    )
    .select(ITEM_COLUMNS)
  if (error) return fail(error)
  return (data ?? []) as ClassItem[]
}

/** Las filas de una carpeta. «General» también recoge las que no tienen tema. */
const inFolder = (classId: string, folder: string) => {
  const topics = folder === 'General' ? ['', 'General'] : [folder]
  return { classId, topics }
}

export const renameFolder = async (classId: string, from: string, to: string): Promise<void> => {
  const f = inFolder(classId, from)
  const { error } = await supabase
    .from('class_items')
    .update({ topic: to.trim() })
    .eq('class_id', f.classId)
    .in('topic', f.topics)
    .select('id')
  if (error) fail(error)
}

export const deleteFolder = async (classId: string, folder: string): Promise<void> => {
  const f = inFolder(classId, folder)
  const { error } = await supabase.from('class_items').delete().eq('class_id', f.classId).in('topic', f.topics)
  if (error) fail(error)
}

export const moveItem = async (itemId: string, topic: string): Promise<void> => {
  const { data, error } = await supabase
    .from('class_items')
    .update({ topic: topic.trim() })
    .eq('id', itemId)
    .select('id')
  if (error) return fail(error)
  if (!data || data.length === 0) throw new Error('No tienes permiso para mover esta palabra.')
}

export const deleteItem = async (itemId: string): Promise<void> => {
  const { data, error } = await supabase.from('class_items').delete().eq('id', itemId).select('id')
  if (error) return fail(error)
  if (!data || data.length === 0) throw new Error('No tienes permiso para borrar esta palabra.')
}

export const approveItem = async (itemId: string): Promise<void> => {
  const { data, error } = await supabase
    .from('class_items')
    .update({ status: 'approved' })
    .eq('id', itemId)
    .select('id')
  if (error) return fail(error)
  if (!data || data.length === 0) throw new Error('No tienes permiso para aprobar esta palabra.')
}

/* ---------- Chat ---------- */

export const listMessages = async (classId: string): Promise<ClassMessage[]> => {
  const { data, error } = await supabase
    .from('class_messages')
    .select('id, class_id, user_id, sender_name, content, created_at')
    .eq('class_id', classId)
    .order('created_at', { ascending: false })
    .limit(CHAT_HISTORY)
  if (error) return fail(error)
  return ((data ?? []) as ClassMessage[]).reverse()
}

export const sendMessage = async (
  classId: string,
  userId: string,
  senderName: string,
  content: string,
): Promise<ClassMessage> => {
  const text = content.trim()
  if (text.length === 0) throw new Error('Escribe algo antes de enviar.')
  if (text.length > MESSAGE_MAX) throw new Error(`El mensaje no puede pasar de ${MESSAGE_MAX} caracteres.`)
  const { data, error } = await supabase
    .from('class_messages')
    .insert({ class_id: classId, user_id: userId, sender_name: senderName, content: text })
    .select('id, class_id, user_id, sender_name, content, created_at')
    .single()
  if (error) return fail(error)
  return data as ClassMessage
}

export const deleteMessage = async (messageId: string): Promise<void> => {
  const { data, error } = await supabase.from('class_messages').delete().eq('id', messageId).select('id')
  if (error) return fail(error)
  if (!data || data.length === 0) throw new Error('No puedes borrar este mensaje.')
}

type ChatHandlers = {
  onInsert: (message: ClassMessage) => void
  onDelete: (messageId: string) => void
}

/** Suscripción en tiempo real a la clase. Devuelve la función para cancelarla. */
export const subscribeToChat = (classId: string, handlers: ChatHandlers): (() => void) => {
  const channel = supabase
    .channel(`class-chat:${classId}`)
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'class_messages', filter: `class_id=eq.${classId}` },
      (payload) => handlers.onInsert(payload.new as ClassMessage),
    )
    // Los DELETE no admiten filtro por columna: solo usamos el id para quitar el mensaje si lo tenemos.
    .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'class_messages' }, (payload) => {
      const id = (payload.old as { id?: string }).id
      if (id) handlers.onDelete(id)
    })
    .subscribe()
  return () => {
    void supabase.removeChannel(channel)
  }
}
