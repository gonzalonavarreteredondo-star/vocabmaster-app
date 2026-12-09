/**
 * Corrección tolerante de respuestas escritas.
 * Acepta mayúsculas, tildes, artículos/"to" iniciales, puntuación y una errata pequeña.
 */
export type Verdict = 'correct' | 'typo' | 'wrong'

const LEADING = /^(to|the|a|an|el|la|los|las|un|una|unos|unas)\s+/

export const normalize = (s: string): string =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[’']/g, "'")
    .replace(/[^\p{L}\p{N}' ]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(LEADING, '')

const levenshtein = (a: string, b: string): number => {
  if (a === b) return 0
  const row = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    let prev = row[0]
    row[0] = i
    for (let j = 1; j <= b.length; j++) {
      const tmp = row[j]
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1))
      prev = tmp
    }
  }
  return row[b.length]
}

/** Divide "mejorar; perfeccionar / optimizar" en alternativas. */
const expand = (accepted: string[]): string[] =>
  accepted.flatMap((a) => a.split(/[;/|]|,\s/)).map(normalize).filter(Boolean)

export const checkAnswer = (input: string, accepted: string[]): Verdict => {
  const given = normalize(input)
  if (!given) return 'wrong'
  const options = expand(accepted)
  if (options.includes(given)) return 'correct'
  const tolerance = (len: number) => (len <= 4 ? 0 : len <= 8 ? 1 : 2)
  return options.some((o) => levenshtein(given, o) <= tolerance(o.length)) ? 'typo' : 'wrong'
}

/** La respuesta aceptada más parecida a lo escrito (para enseñar "casi: era X" con la palabra que buscabas). */
export const closestAnswer = (input: string, accepted: string[]): string | null => {
  const given = normalize(input)
  const raw = accepted.flatMap((a) => a.split(/[;/|]|,\s/)).map((a) => a.trim()).filter(Boolean)
  let best: string | null = null
  let bestD = Infinity
  for (const a of raw) {
    const d = levenshtein(given, normalize(a))
    if (d < bestD) [best, bestD] = [a, d]
  }
  return best
}

/** ¿La pista contiene alguna de las respuestas? Entonces no se puede enseñar antes de contestar. */
export const revealsAnswer = (note: string | undefined, accepted: string[]): boolean => {
  if (!note) return false
  const n = ` ${normalize(note.replace(/[(),.:;]/g, ' '))} `
  return expand(accepted).some((a) => a.length > 1 && n.includes(` ${a} `))
}
