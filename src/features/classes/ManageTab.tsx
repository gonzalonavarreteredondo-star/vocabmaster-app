import { Check, ClipboardCopy, ShieldCheck, Trash2, X } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { deleteClass, type ClassItem, type ClassRow } from './classesApi'
import { ConfirmDialog } from './ConfirmDialog'
import { ErrorNote } from './Notices'
import type { useClassItems } from './useClassRoom'

type ItemsApi = ReturnType<typeof useClassItems>

const CodeBox = ({ code }: { code: string }) => {
  const [copied, setCopied] = useState(false)
  const [failed, setFailed] = useState(false)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      setFailed(false)
      window.setTimeout(() => setCopied(false), 2500)
    } catch {
      setFailed(true)
    }
  }

  return (
    <div className="card p-5">
      <h3 className="text-lg">Código para invitar</h3>
      <p className="mt-1 text-sm text-ink-soft">Quien lo escriba en “Unirme con un código” entrará en la clase.</p>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <span className="mark font-mono text-2xl font-bold tracking-[0.3em]">{code}</span>
        <button type="button" className="btn" onClick={copy}>
          {copied ? <Check className="size-5" aria-hidden="true" /> : <ClipboardCopy className="size-5" aria-hidden="true" />}
          {copied ? 'Copiado' : 'Copiar código'}
        </button>
      </div>
      <p className="mt-2 text-sm" aria-live="polite">
        {copied && <span className="font-semibold text-ok">Código copiado al portapapeles.</span>}
        {failed && <span className="font-semibold text-bad">No he podido copiarlo. Selecciónalo a mano.</span>}
      </p>
    </div>
  )
}

type PendingProps = { items: ItemsApi; pending: ClassItem[] }

const PendingList = ({ items, pending }: PendingProps) => {
  const [busyId, setBusyId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const run = async (id: string, action: () => Promise<void>) => {
    setBusyId(id)
    setError(null)
    try {
      await action()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Algo ha fallado.')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <section aria-labelledby="pending-title" className="space-y-3">
      <h3 id="pending-title" className="flex items-center gap-2 text-lg">
        <ShieldCheck className="size-5" aria-hidden="true" /> Palabras por revisar ({pending.length})
      </h3>
      {error && <ErrorNote message={error} />}
      {pending.length === 0 ? (
        <p className="card p-5 text-ink-soft">No hay nada pendiente. Todo al día.</p>
      ) : (
        <ul className="space-y-3">
          {pending.map((i) => (
            <li key={i.id} className="card p-4">
              <p className="font-display text-lg font-semibold">{i.term}</p>
              <p className="text-ink-soft">{i.definition}</p>
              {i.example && <p className="mt-1 text-sm italic text-ink-soft">“{i.example}”</p>}
              {i.flag_reason && <p className="mt-1 text-sm text-ink-faint">Motivo del aviso: {i.flag_reason}</p>}
              <div className="mt-3 flex flex-col gap-3 sm:flex-row">
                <button
                  type="button"
                  className="btn btn-mark flex-1"
                  disabled={busyId === i.id}
                  onClick={() => run(i.id, () => items.approve(i.id))}
                >
                  <Check className="size-5" aria-hidden="true" /> Aprobar
                </button>
                <button
                  type="button"
                  className="btn flex-1"
                  disabled={busyId === i.id}
                  onClick={() => run(i.id, () => items.remove(i.id))}
                >
                  <X className="size-5" aria-hidden="true" /> Rechazar y borrar
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

type Props = { cls: ClassRow; items: ItemsApi; isOwner: boolean; canModerate: boolean }

export const ManageTab = ({ cls, items, isOwner, canModerate }: Props) => {
  const navigate = useNavigate()
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const pending = items.items.filter((i) => i.status === 'pending')

  const remove = async () => {
    setBusy(true)
    setError(null)
    try {
      await deleteClass(cls.id)
      navigate('/clases', { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Algo ha fallado.')
      setConfirming(false)
      setBusy(false)
    }
  }

  return (
    <div className="space-y-5">
      <CodeBox code={cls.code} />
      {canModerate && <PendingList items={items} pending={pending} />}
      {isOwner && (
        <section className="card border-bad p-5">
          <h3 className="text-lg">Borrar la clase</h3>
          <p className="mt-1 text-sm text-ink-soft">
            Se borran para siempre sus palabras, el chat y la lista de miembros. No se puede deshacer.
          </p>
          {error && (
            <div className="mt-3">
              <ErrorNote message={error} />
            </div>
          )}
          <button type="button" className="btn mt-4 text-bad" onClick={() => setConfirming(true)}>
            <Trash2 className="size-5" aria-hidden="true" /> Borrar clase
          </button>
        </section>
      )}
      {confirming && (
        <ConfirmDialog
          title={`¿Borrar “${cls.name}”?`}
          body="Se perderán todas las palabras y mensajes de la clase, y nadie podrá volver a entrar con el código."
          confirmLabel="Sí, borrar la clase"
          busy={busy}
          onConfirm={remove}
          onCancel={() => setConfirming(false)}
        />
      )}
    </div>
  )
}
