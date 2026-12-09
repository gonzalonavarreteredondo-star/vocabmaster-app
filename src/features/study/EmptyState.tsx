import { Home, Sparkles } from 'lucide-react'
import { Link } from 'react-router'
import type { PendingCounts, StudySource } from './session'

type Props = { source: StudySource; counts: PendingCounts; newPerDay: number; bankEmpty: boolean }

export const EmptyState = ({ source, counts, newPerDay, bankEmpty }: Props) => {
  const canLearnNew = counts.unseen > 0 && source !== 'new' && source !== 'mistakes'
  let title = 'No tienes nada pendiente hoy 🎉'
  let text = 'Has repasado todo lo que tocaba. Vuelve más tarde o mañana: las palabras volverán justo cuando toque.'

  if (bankEmpty) {
    title = 'Aquí todavía no hay palabras'
    text = 'No hemos encontrado palabras con esos filtros. Prueba con otro tema o nivel.'
  } else if (source === 'mistakes') {
    title = 'No tienes fallos pendientes'
    text = 'Cuando falles una palabra, aparecerá aquí para que la repases.'
  } else if (source === 'new') {
    title = 'No quedan palabras nuevas'
    text = 'Has visto todas las palabras de tu nivel. Sube de nivel en el inicio para encontrar más.'
  } else if (source === 'topic' || source === 'level') {
    title = 'Nada que estudiar aquí'
    text = 'No hay palabras para esta selección.'
  } else if (counts.newRemaining === 0 && counts.unseen > 0) {
    text = `Hoy ya has llegado a tu límite de ${newPerDay} palabras nuevas. Si te sobran ganas, puedes seguir con más.`
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col items-center justify-center gap-6 px-4 py-10 text-center">
      <h1 className="text-3xl">{title}</h1>
      <p className="text-ink-soft">{text}</p>
      <div className="flex w-full flex-col gap-3">
        {canLearnNew && !bankEmpty && (
          <Link to="/aprender?source=new" className="btn btn-mark w-full">
            <Sparkles className="size-5" aria-hidden /> Aprender palabras nuevas
          </Link>
        )}
        <Link to="/" className="btn w-full">
          <Home className="size-5" aria-hidden /> Volver al inicio
        </Link>
      </div>
    </main>
  )
}
