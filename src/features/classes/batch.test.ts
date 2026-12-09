import { describe, expect, it } from 'vitest'
import type { Word } from '../../types'
import { buildBankLookup, parseBatch } from './batch'

const w = (en: string, es: string[], level: Word['level'] = 'A1'): Word => ({
  id: `${level}-${en}`,
  en,
  pos: 'noun',
  level,
  es,
  topics: ['food'],
  ex: { en: `I like ${en}.`, es: '' },
})

const bank = buildBankLookup([w('apple', ['manzana']), w('apple', ['poma'], 'B2'), w('kitchen', ['cocina'])])

describe('parseBatch', () => {
  it('acepta varios separadores y quita viñetas', () => {
    const rows = parseBatch('1. dog - perro\n- cat: gato\nhouse\tcasa\ntree = árbol', 'Unidad 1', [], bank)
    expect(rows.map((r) => [r.term, r.definition, r.status])).toEqual([
      ['dog', 'perro', 'ok'],
      ['cat', 'gato', 'ok'],
      ['house', 'casa', 'ok'],
      ['tree', 'árbol', 'ok'],
    ])
    expect(rows[0].item?.topic).toBe('Unidad 1')
  })

  it('no parte palabras con guion', () => {
    expect(parseBatch('ice-cream - helado', 'X', [], bank)[0].term).toBe('ice-cream')
  })

  it('completa con el banco (nivel más bajo) y marca lo que falta', () => {
    const rows = parseBatch('Apple\nzorblax\n\n', 'X', [], bank)
    expect(rows[0]).toMatchObject({ status: 'bank', definition: 'manzana' })
    expect(rows[0].item?.example).toBe('I like apple.')
    expect(rows[1]).toMatchObject({ status: 'missing' })
    expect(rows[1].item).toBeUndefined()
    expect(rows).toHaveLength(2)
  })

  it('salta duplicados de la clase y de la propia lista', () => {
    const rows = parseBatch('kitchen\ndog - perro\nDOG - can', 'X', ['Kitchen'], bank)
    expect(rows.map((r) => r.status)).toEqual(['duplicate', 'ok', 'duplicate'])
  })
})
