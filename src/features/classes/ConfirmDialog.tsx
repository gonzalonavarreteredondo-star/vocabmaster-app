import { useEffect, useId, useRef } from 'react'

type Props = {
  title: string
  body: string
  confirmLabel: string
  busy?: boolean
  onConfirm: () => void
  onCancel: () => void
}

/** Diálogo de confirmación: Esc cierra, el foco empieza en "Cancelar" (la opción segura). */
export const ConfirmDialog = ({ title, body, confirmLabel, busy = false, onConfirm, onCancel }: Props) => {
  const titleId = useId()
  const cancelRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    cancelRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onCancel])

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/50 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] md:items-center">
      <div role="dialog" aria-modal="true" aria-labelledby={titleId} className="card w-full max-w-md p-6">
        <h2 id={titleId} className="text-xl">
          {title}
        </h2>
        <p className="mt-2 text-ink-soft">{body}</p>
        <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button ref={cancelRef} type="button" className="btn" onClick={onCancel} disabled={busy}>
            Cancelar
          </button>
          <button type="button" className="btn btn-primary" onClick={onConfirm} disabled={busy}>
            {busy ? 'Un momento…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
