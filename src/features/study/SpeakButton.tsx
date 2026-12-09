import { Turtle, Volume2 } from 'lucide-react'
import { useSettings } from '../../app/settings'
import { canSpeak, speak } from '../../lib/speech'

type Props = {
  text: string
  /** Lectura lenta, para oír bien cada sonido. */
  slow?: boolean
  label?: string
  disabled?: boolean
  className?: string
}

export const SpeakButton = ({ text, slow = false, label, disabled = false, className = '' }: Props) => {
  const { settings } = useSettings()
  if (!canSpeak()) return null
  const Icon = slow ? Turtle : Volume2
  return (
    <button
      type="button"
      className={`btn size-12 shrink-0 px-0 ${className}`}
      aria-label={label ?? (slow ? `Escuchar «${text}» despacio` : `Escuchar «${text}»`)}
      disabled={disabled}
      tabIndex={disabled ? -1 : undefined}
      onClick={(e) => {
        e.stopPropagation()
        speak(text, settings.accent, slow ? settings.speechRate * 0.6 : settings.speechRate)
      }}
    >
      <Icon className="size-5" aria-hidden />
    </button>
  )
}
