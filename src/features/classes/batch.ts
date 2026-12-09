import type { Word } from '../../types'
import type { ClassItem, NewItem } from './classesApi'

/* Lógica pura de carpetas y lotes de palabras de clase (sin React ni Supabase). */

export const DEFAULT_FOLDER = 'General'
export const FOLDER_MAX = 40
export const BATCH_MAX = 100

export const folderOf = (item: Pick<ClassItem, 'topic'>): string => item.topic.trim() || DEFAULT_FOLDER

/** Para comparar palabras: minúsculas, sin espacios de más ni comillas. */
export const termKey = (term: string): string =>
  term
    .toLowerCase()
    .replace(/[’‘`]/g, "'")
    .replace(/\s+/g, ' ')
    .trim()

export type BankLookup = Map<string, Word>

/** Índice del banco por palabra en inglés; si se repite, gana la de nivel más bajo (llega antes). */
export const buildBankLookup = (words: Word[]): BankLookup => {
  const map: BankLookup = new Map()
  for (const w of words) {
    const key = termKey(w.en)
    if (!map.has(key)) map.set(key, w)
  }
  return map
}

export const wordToItem = (w: Word, topic: string): NewItem => ({
  term: w.en,
  definition: w.es.slice(0, 3).join('; '),
  pos: w.pos,
  example: w.ex?.en ?? '',
  topic,
})

export type LineStatus = 'ok' | 'bank' | 'duplicate' | 'missing'

export type ParsedLine = {
  line: number
  term: string
  definition: string
  status: LineStatus
  item?: NewItem
}

/* Separadores admitidos entre palabra y traducción, en este orden. */
const SEPARATORS = [/\t/, /\s+[-–—]\s+/, /\s*=\s*/, /\s*:\s*/]
const BULLET = /^\s*(?:[-*•·]|\d+[.)])\s+/

const splitLine = (raw: string): [string, string] => {
  const line = raw.replace(BULLET, '').trim()
  for (const sep of SEPARATORS) {
    const m = sep.exec(line)
    if (m && m.index > 0) return [line.slice(0, m.index).trim(), line.slice(m.index + m[0].length).trim()]
  }
  return [line, '']
}

/**
 * Convierte el texto pegado en filas revisables. Una palabra por línea:
 * «apple - manzana», «apple: manzana», «apple<TAB>manzana» (copiado de una hoja) o solo «apple».
 */
export const parseBatch = (
  text: string,
  topic: string,
  existing: Iterable<string>,
  bank: BankLookup,
): ParsedLine[] => {
  const seen = new Set([...existing].map(termKey))
  const rows: ParsedLine[] = []
  text.split(/\r?\n/).forEach((raw, index) => {
    const [term, given] = splitLine(raw)
    if (!term) return
    const key = termKey(term)
    const base = { line: index + 1, term: term.slice(0, 80), definition: given.slice(0, 200) }
    if (seen.has(key)) return rows.push({ ...base, status: 'duplicate' })
    seen.add(key)
    const found = bank.get(key)
    if (!given && !found) return rows.push({ ...base, status: 'missing' })
    const item: NewItem = found
      ? { ...wordToItem(found, topic), term: base.term, definition: base.definition || wordToItem(found, topic).definition }
      : { term: base.term, definition: base.definition, pos: '', example: '', topic }
    rows.push({ ...base, definition: item.definition, status: given ? 'ok' : 'bank', item })
  })
  return rows
}
