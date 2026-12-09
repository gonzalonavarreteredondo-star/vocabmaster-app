import type { LEVELS } from './config'

export type Level = (typeof LEVELS)[number]

/** Una palabra del banco. `es[0]` es la traducción principal; el resto también se aceptan como correctas. */
export type Word = {
  id: string
  en: string
  pos: string
  level: Level
  ipa?: string
  es: string[]
  /** Explicación breve en español, para distinguir sentidos ("bank" de río vs. de dinero). */
  note?: string
  topics: string[]
  ex?: { en: string; es: string }
}

/** Respuesta abierta: cualquier elemento de `accept` es correcto. */
export type OpenAnswer = { accept: string[] }

export type ChoiceQuestion = {
  id: string
  prompt: string
  options: string[]
  /** Índices correctos (puede haber más de uno). */
  correct: number[]
  explain?: string
}

export type GrammarTopic = {
  id: string
  title: string
  level: Level
  notes: string
  questions: ChoiceQuestion[]
}

export type RephrasingItem = {
  id: string
  kind: 'keyword' | 'register' | 'combine'
  level: Level
  original: string
  keyword?: string
  gapped: string
  answer: OpenAnswer
  explain?: string
}

export type ListeningScenario = {
  id: string
  title: string
  level: Level
  script: string
  gaps: { index: number; answer: OpenAnswer }[]
  questions: ChoiceQuestion[]
}

export type ReadingArticle = {
  id: string
  title: string
  level: Level
  body: string
  questions: ChoiceQuestion[]
}

export type StudyMode = 'flashcard' | 'choice' | 'type' | 'listen' | 'cloze' | 'match'

export type Profile = {
  id: string
  username: string
  display_name: string | null
  role: 'admin' | 'guest'
  cefr_level: Level | null
  learning_goal: string | null
  onboarding_completed: boolean
  xp: number
  streak: number
}
