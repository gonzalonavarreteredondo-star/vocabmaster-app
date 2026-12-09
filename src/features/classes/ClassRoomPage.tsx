import { ArrowLeft, BookText, LogOut, MessagesSquare, Settings2, Trophy, type LucideIcon } from 'lucide-react'
import { useState, type KeyboardEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { useAuth } from '../../app/auth'
import { leaveClass, type ClassRow } from './classesApi'
import { ChatTab } from './ChatTab'
import { ConfirmDialog } from './ConfirmDialog'
import { ManageTab } from './ManageTab'
import { ErrorNote, LoadingNote, NeedsAccount } from './Notices'
import { RankingTab } from './RankingTab'
import { useClassItems, useClassRoom } from './useClassRoom'
import { WordsTab } from './WordsTab'

type TabId = 'ranking' | 'words' | 'chat' | 'manage'
type Tab = { id: TabId; label: string; icon: LucideIcon }

const BASE_TABS: Tab[] = [
  { id: 'ranking', label: 'Ranking', icon: Trophy },
  { id: 'words', label: 'Palabras', icon: BookText },
  { id: 'chat', label: 'Chat', icon: MessagesSquare },
]
const MANAGE_TAB: Tab = { id: 'manage', label: 'Gestión', icon: Settings2 }

type RoomProps = { cls: ClassRow; userId: string; isOwner: boolean; canModerate: boolean }

const Room = ({ cls, userId, isOwner, canModerate }: RoomProps) => {
  const navigate = useNavigate()
  const { profile } = useAuth()
  const items = useClassItems(cls.id, userId)
  const [tab, setTab] = useState<TabId>('words')
  const [leaving, setLeaving] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const tabs = isOwner || canModerate ? [...BASE_TABS, MANAGE_TAB] : BASE_TABS
  const pendingCount = canModerate ? items.items.filter((i) => i.status === 'pending').length : 0
  const senderName = profile?.display_name || profile?.username || 'Alumno'

  const onTabKey = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    if (step === 0) return
    e.preventDefault()
    const next = tabs[(index + step + tabs.length) % tabs.length]
    setTab(next.id)
    document.getElementById(`tab-${next.id}`)?.focus()
  }

  const leave = async () => {
    setBusy(true)
    setError(null)
    try {
      await leaveClass(cls.id, userId)
      navigate('/clases', { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Algo ha fallado.')
      setLeaving(false)
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <header>
        <Link to="/clases" className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-ink-soft">
          <ArrowLeft className="size-4" aria-hidden="true" /> Mis clases
        </Link>
        <h1 className="text-3xl">{cls.name}</h1>
        {cls.description && <p className="mt-1 text-ink-soft">{cls.description}</p>}
      </header>

      <div role="tablist" aria-label="Secciones de la clase" className="flex gap-1 overflow-x-auto rounded-2xl bg-paper-2 p-1">
        {tabs.map(({ id, label, icon: Icon }, index) => (
          <button
            key={id}
            id={`tab-${id}`}
            type="button"
            role="tab"
            aria-selected={tab === id}
            aria-controls={`panel-${id}`}
            tabIndex={tab === id ? 0 : -1}
            onClick={() => setTab(id)}
            onKeyDown={(e) => onTabKey(e, index)}
            className={`flex min-h-12 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-3 font-semibold ${
              tab === id ? 'bg-mark-yellow text-[#1f2a44]' : 'text-ink-soft'
            }`}
          >
            <Icon className="size-5" aria-hidden="true" />
            {label}
            {id === 'manage' && pendingCount > 0 && (
              <span className="chip bg-paper px-2 py-0 text-xs text-ink">{pendingCount}</span>
            )}
          </button>
        ))}
      </div>

      <div id={`panel-${tab}`} role="tabpanel" aria-labelledby={`tab-${tab}`}>
        {tab === 'ranking' && <RankingTab classId={cls.id} userId={userId} />}
        {tab === 'words' && <WordsTab items={items} userId={userId} canManage={isOwner || canModerate} />}
        {tab === 'chat' && <ChatTab classId={cls.id} userId={userId} senderName={senderName} />}
        {tab === 'manage' && <ManageTab cls={cls} items={items} isOwner={isOwner} canModerate={canModerate} />}
      </div>

      {!isOwner && tab !== 'chat' && (
        <div>
          {error && <ErrorNote message={error} />}
          <button type="button" className="btn btn-ghost text-ink-soft" onClick={() => setLeaving(true)}>
            <LogOut className="size-5" aria-hidden="true" /> Salir de la clase
          </button>
        </div>
      )}
      {leaving && (
        <ConfirmDialog
          title={`¿Salir de “${cls.name}”?`}
          body="Dejarás de ver sus palabras y el chat. Podrás volver a entrar con el código."
          confirmLabel="Salir de la clase"
          busy={busy}
          onConfirm={leave}
          onCancel={() => setLeaving(false)}
        />
      )}
    </div>
  )
}

export const ClassRoomPage = () => {
  const { classId } = useParams()
  const { session, loading: authLoading } = useAuth()
  const userId = session?.user.id ?? null
  const room = useClassRoom(classId, userId)

  if (authLoading) return <LoadingNote />
  if (!userId) return <NeedsAccount />
  if (room.status === 'loading') return <LoadingNote />

  if (room.status === 'error' || room.status === 'missing' || !room.cls) {
    return (
      <div className="card mx-auto mt-6 max-w-lg p-6 text-center">
        <h1 className="text-2xl">No encontramos esta clase</h1>
        <p className="mt-2 text-ink-soft">
          {room.error ?? 'Puede que la hayan borrado o que ya no estés dentro. Prueba con el código otra vez.'}
        </p>
        <Link to="/clases" className="btn btn-mark mt-5">
          Volver a mis clases
        </Link>
      </div>
    )
  }

  return <Room cls={room.cls} userId={userId} isOwner={room.isOwner} canModerate={room.canModerate} />
}
