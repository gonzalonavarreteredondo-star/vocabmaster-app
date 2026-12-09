import { SendHorizontal, Trash2 } from 'lucide-react'
import { Fragment, useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { MESSAGE_MAX, type ClassMessage } from './classesApi'
import { ErrorNote, LoadingNote } from './Notices'
import { inputCls } from './styles'
import { useClassChat } from './useClassRoom'

const timeOf = (iso: string): string =>
  new Date(iso).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })

const dayOf = (iso: string): string =>
  new Date(iso).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })

type BubbleProps = { message: ClassMessage; mine: boolean; onDelete: (id: string) => void }

const Bubble = ({ message, mine, onDelete }: BubbleProps) => (
  <li className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
    <div
      className={`max-w-[85%] rounded-2xl px-4 py-2 ${
        mine ? 'bg-mark-yellow text-[#1f2a44]' : 'border border-rule bg-paper-2'
      }`}
    >
      {!mine && <p className="text-sm font-semibold text-ink-soft">{message.sender_name || 'Alumno'}</p>}
      <p className="whitespace-pre-wrap break-words">{message.content}</p>
      <p className={`mt-0.5 flex items-center justify-end gap-1 text-xs ${mine ? 'text-[#1f2a44]' : 'text-ink-faint'}`}>
        <time dateTime={message.created_at}>{timeOf(message.created_at)}</time>
        {mine && (
          <button
            type="button"
            className="-my-3 -mr-3 grid size-11 place-items-center"
            aria-label="Borrar mi mensaje"
            onClick={() => onDelete(message.id)}
          >
            <Trash2 className="size-4" aria-hidden="true" />
          </button>
        )}
      </p>
    </div>
  </li>
)

type Props = { classId: string; userId: string; senderName: string }

export const ChatTab = ({ classId, userId, senderName }: Props) => {
  const chat = useClassChat(classId, userId, senderName)
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const listRef = useRef<HTMLUListElement>(null)
  const endRef = useRef<HTMLDivElement>(null)
  const stick = useRef(true)

  const nearBottom = useCallback(() => {
    const end = endRef.current
    const list = listRef.current
    if (!end || !list) return true
    const limit = Math.min(list.getBoundingClientRect().bottom, window.innerHeight)
    return end.getBoundingClientRect().top - limit < 120
  }, [])

  useEffect(() => {
    const update = () => {
      stick.current = nearBottom()
    }
    const list = listRef.current
    window.addEventListener('scroll', update, { passive: true })
    list?.addEventListener('scroll', update, { passive: true })
    return () => {
      window.removeEventListener('scroll', update)
      list?.removeEventListener('scroll', update)
    }
  }, [nearBottom, chat.loading, chat.messages.length > 0])

  const last = chat.messages.at(-1)
  useEffect(() => {
    if (!last) return
    if (stick.current || last.user_id === userId) endRef.current?.scrollIntoView({ block: 'end' })
  }, [last, userId])

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const content = text.trim()
    if (!content || busy) return
    setBusy(true)
    setError(null)
    try {
      await chat.send(content)
      setText('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se ha podido enviar.')
    } finally {
      setBusy(false)
    }
  }

  const remove = async (id: string) => {
    try {
      await chat.remove(id)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se ha podido borrar.')
    }
  }

  if (chat.loading) return <LoadingNote />

  return (
    <section aria-label="Chat de la clase">
      {chat.error && <ErrorNote message={chat.error} />}
      {chat.messages.length === 0 && !chat.error ? (
        <div className="card p-6 text-center">
          <p className="hand text-2xl text-ink-soft">Nadie ha escrito todavía</p>
          <p className="mt-1 text-sm text-ink-soft">Rompe el hielo: saluda a la clase.</p>
        </div>
      ) : (
        <ul
          ref={listRef}
          role="log"
          aria-label="Mensajes de la clase"
          className="space-y-2 pb-32 md:max-h-[60dvh] md:overflow-y-auto md:pb-2"
        >
          {chat.messages.map((m, i) => {
            const prev = chat.messages[i - 1]
            const newDay = !prev || dayOf(prev.created_at) !== dayOf(m.created_at)
            return (
              <Fragment key={m.id}>
                {newDay && (
                  <li className="py-2 text-center text-xs font-semibold capitalize text-ink-faint" aria-hidden="true">
                    {dayOf(m.created_at)}
                  </li>
                )}
                <Bubble message={m} mine={m.user_id === userId} onDelete={remove} />
              </Fragment>
            )
          })}
        </ul>
      )}
      <div ref={endRef} />

      <form
        onSubmit={submit}
        className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-20 border-t border-rule bg-paper px-3 py-3 md:static md:mt-3 md:border-0 md:bg-transparent md:p-0"
      >
        {error && (
          <div className="mb-2" aria-live="polite">
            <ErrorNote message={error} />
          </div>
        )}
        <div className="flex items-end gap-2">
          <div className="min-w-0 flex-1">
            <label htmlFor="chat-input" className="sr-only">
              Escribe un mensaje
            </label>
            <input
              id="chat-input"
              className={inputCls}
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={MESSAGE_MAX}
              placeholder="Escribe un mensaje…"
              enterKeyHint="send"
              autoComplete="off"
            />
            {text.length > MESSAGE_MAX - 150 && (
              <p className="mt-1 text-xs text-ink-faint" aria-live="polite">
                {text.length}/{MESSAGE_MAX}
              </p>
            )}
          </div>
          <button type="submit" className="btn btn-primary shrink-0" disabled={busy || !text.trim()}>
            <SendHorizontal className="size-5" aria-hidden="true" />
            <span className="sr-only md:not-sr-only">Enviar</span>
          </button>
        </div>
      </form>
    </section>
  )
}
