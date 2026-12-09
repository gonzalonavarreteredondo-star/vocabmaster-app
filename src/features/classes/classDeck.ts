import type { Level, Word } from '../../types'
import type { ClassItem } from './classesApi'

/** Clave de sessionStorage que lee el estudio con `?source=class`. */
export const CLASS_DECK_KEY = 'spiki:class-deck'

const splitMeanings = (definition: string): string[] => {
  const parts = definition
    .split(/[;/]/)
    .map((p) => p.trim())
    .filter(Boolean)
  return parts.length > 0 ? parts : [definition.trim()]
}

/** Convierte una palabra de clase al tipo `Word` que usa el estudio principal. */
export const itemToWord = (item: ClassItem, level: Level): Word => ({
  id: `class-${item.id}`,
  en: item.term,
  pos: item.pos,
  level,
  es: splitMeanings(item.definition),
  topics: ['class'],
  ...(item.example ? { ex: { en: item.example, es: '' } } : {}),
})

export const buildClassDeck = (items: ClassItem[], level: Level): Word[] =>
  items.filter((i) => i.status === 'approved' && i.term.trim() && i.definition.trim()).map((i) => itemToWord(i, level))

/** Guarda el mazo y devuelve cuántas palabras se guardaron. */
export const saveClassDeck = (items: ClassItem[], level: Level): number => {
  const deck = buildClassDeck(items, level)
  sessionStorage.setItem(CLASS_DECK_KEY, JSON.stringify(deck))
  return deck.length
}
