import { createContext, use, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Level } from '../types'

export type Settings = {
  level: Level
  /** en→es: ves inglés y respondes en español; es→en al revés. */
  direction: 'en-es' | 'es-en'
  dark: boolean | 'system'
  sound: boolean
  accent: 'en-GB' | 'en-US' | 'en-AU'
  speechRate: number
  newPerDay: number
  topics: string[]
}

const DEFAULTS: Settings = {
  level: 'A2',
  direction: 'en-es',
  dark: 'system',
  sound: true,
  accent: 'en-GB',
  speechRate: 0.95,
  newPerDay: 10,
  topics: [],
}

const KEY = 'spiki:v1:settings'

type Ctx = { settings: Settings; update: (patch: Partial<Settings>) => void }
const SettingsContext = createContext<Ctx | null>(null)

export const SettingsProvider = ({ children }: { children: ReactNode }) => {
  const [settings, setSettings] = useState<Settings>(() => {
    try {
      return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }
    } catch {
      return DEFAULTS
    }
  })

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(settings))
    const media = matchMedia('(prefers-color-scheme: dark)')
    const apply = () =>
      document.documentElement.classList.toggle(
        'dark',
        settings.dark === 'system' ? media.matches : settings.dark,
      )
    apply()
    media.addEventListener('change', apply)
    return () => media.removeEventListener('change', apply)
  }, [settings])

  const value = useMemo<Ctx>(
    () => ({ settings, update: (patch) => setSettings((s) => ({ ...s, ...patch })) }),
    [settings],
  )
  return <SettingsContext value={value}>{children}</SettingsContext>
}

export const useSettings = () => {
  const ctx = use(SettingsContext)
  if (!ctx) throw new Error('useSettings fuera de SettingsProvider')
  return ctx
}
