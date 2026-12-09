import { CircleAlert, LogIn } from 'lucide-react'
import { Link } from 'react-router'

export const NeedsAccount = () => (
  <section className="card mx-auto mt-6 max-w-lg p-6 text-center">
    <h1 className="text-2xl">Las clases necesitan una cuenta</h1>
    <p className="mt-2 text-ink-soft">
      Para compartir palabras, chatear y salir en el ranking de tu clase tenemos que saber quién eres. Crear la
      cuenta es gratis y tu progreso de estudio se guarda.
    </p>
    <Link to="/entrar" className="btn btn-mark mt-5">
      <LogIn className="size-5" aria-hidden="true" /> Entrar o crear cuenta
    </Link>
  </section>
)

export const ErrorNote = ({ message }: { message: string }) => (
  <p role="alert" className="flex items-start gap-2 text-sm font-semibold text-bad">
    <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
    <span>{message}</span>
  </p>
)

export const LoadingNote = ({ text = 'pasando página…' }: { text?: string }) => (
  <div className="grid min-h-[30dvh] place-items-center" role="status">
    <span className="hand text-ink-faint">{text}</span>
  </div>
)
