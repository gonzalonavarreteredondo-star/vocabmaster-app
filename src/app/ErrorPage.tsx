import { isRouteErrorResponse, Link, useRouteError } from 'react-router'

const RELOAD_KEY = 'spiki-reloaded-after-deploy'

/** Tras publicar una versión nueva, los trozos antiguos de la app ya no existen: recargamos una vez. */
const isStaleChunk = (error: unknown) =>
  error instanceof Error && /dynamically imported module|Importing a module script failed|Loading chunk/i.test(error.message)

export const ErrorPage = () => {
  const error = useRouteError()
  const notFound = isRouteErrorResponse(error) && error.status === 404

  if (isStaleChunk(error) && !sessionStorage.getItem(RELOAD_KEY)) {
    sessionStorage.setItem(RELOAD_KEY, '1')
    location.reload()
    return null
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
      <p className="hand text-2xl text-ink-soft">{notFound ? 'página en blanco' : 'vaya…'}</p>
      <h1 className="font-display text-4xl font-black">{notFound ? 'Esta página no existe' : 'Algo ha fallado'}</h1>
      <p className="text-ink-soft">
        {notFound
          ? 'Puede que el enlace esté mal escrito o que la página ya no exista.'
          : 'No has perdido tu progreso. Prueba a recargar la página.'}
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        {!notFound && (
          <button type="button" className="btn btn-primary" onClick={() => location.reload()}>
            Recargar
          </button>
        )}
        <Link to="/" className={notFound ? 'btn btn-primary' : 'btn'}>
          Volver al inicio
        </Link>
      </div>
    </main>
  )
}
