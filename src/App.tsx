import { lazy, Suspense } from 'react'
import { createBrowserRouter, RouterProvider } from 'react-router'
import { AppShell } from './app/AppShell'
import { AuthProvider } from './app/auth'
import { ErrorPage } from './app/ErrorPage'
import { ProgressProvider } from './app/progress'
import { SettingsProvider } from './app/settings'
import { HomePage } from './features/home/HomePage'

// Cada sección se descarga solo cuando se abre: la primera carga en el móvil es ligera.
const page = <T extends Record<string, React.ComponentType>>(load: () => Promise<T>, name: keyof T) =>
  lazy(async () => ({ default: (await load())[name] }))

const StudyPage = page(() => import('./features/study/StudyPage'), 'StudyPage')
const FailedPage = page(() => import('./features/failed/FailedPage'), 'FailedPage')
const WordsPage = page(() => import('./features/words/WordsPage'), 'WordsPage')
const PracticeHub = page(() => import('./features/practice/PracticeHub'), 'PracticeHub')
const ClassesPage = page(() => import('./features/classes/ClassesPage'), 'ClassesPage')
const ClassRoomPage = page(() => import('./features/classes/ClassRoomPage'), 'ClassRoomPage')
const ProfilePage = page(() => import('./features/profile/ProfilePage'), 'ProfilePage')
const AuthPage = page(() => import('./features/auth/AuthPage'), 'AuthPage')
const OnboardingPage = page(() => import('./features/onboarding/OnboardingPage'), 'OnboardingPage')

const Loading = () => (
  <div className="grid min-h-[50dvh] place-items-center">
    <span className="hand text-ink-faint">pasando página…</span>
  </div>
)

const router = createBrowserRouter([
  {
    // Página propia para rutas que no existen y errores (en español, sin jerga).
    errorElement: <ErrorPage />,
    children: [
      {
        element: <AppShell />,
        children: [
          { index: true, element: <HomePage /> },
          { path: 'palabras', element: <WordsPage /> },
          { path: 'falladas', element: <FailedPage /> },
          { path: 'practica/*', element: <PracticeHub /> },
          { path: 'clases', element: <ClassesPage /> },
          { path: 'clases/:classId', element: <ClassRoomPage /> },
          { path: 'perfil', element: <ProfilePage /> },
        ],
      },
      // Pantallas a pantalla completa (sin barra de navegación)
      { path: 'aprender', element: <StudyPage /> },
      { path: 'entrar', element: <AuthPage /> },
      { path: 'bienvenida', element: <OnboardingPage /> },
    ],
  },
])

export const App = () => (
  <SettingsProvider>
    <AuthProvider>
      <ProgressProvider>
        <Suspense fallback={<Loading />}>
          <RouterProvider router={router} />
        </Suspense>
      </ProgressProvider>
    </AuthProvider>
  </SettingsProvider>
)
