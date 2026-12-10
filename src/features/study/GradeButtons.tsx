import type { Ref } from 'react'

type Props = {
  /** Lo que propone la app: ese botón sale resaltado, pero decide la persona. */
  suggested: boolean
  onGrade: (ok: boolean) => void
  ref?: Ref<HTMLButtonElement>
}

export const GradeButtons = ({ suggested, onGrade, ref }: Props) => (
  <div className="grid grid-cols-2 gap-3">
    {[false, true].map((ok) => (
      <button
        key={String(ok)}
        ref={ok === suggested ? ref : undefined}
        type="button"
        className={`btn min-h-14 text-lg ${ok === suggested ? 'btn-primary' : ''}`}
        onClick={() => onGrade(ok)}
      >
        {ok ? 'Bien' : 'Mal'}
      </button>
    ))}
  </div>
)
