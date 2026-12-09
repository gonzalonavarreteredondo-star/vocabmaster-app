import { describe, expect, it } from 'vitest'
import { checkAnswer, closestAnswer, revealsAnswer } from './answer'

describe('checkAnswer', () => {
  it('acepta cualquier alternativa', () => {
    expect(checkAnswer('perfeccionar', ['mejorar', 'perfeccionar'])).toBe('correct')
  })
  it('ignora tildes, mayúsculas y artículos', () => {
    expect(checkAnswer('La Canción', ['canción'])).toBe('correct')
    expect(checkAnswer('to improve', ['improve'])).toBe('correct')
  })
  it('separa alternativas escritas con ; o /', () => {
    expect(checkAnswer('optimizar', ['mejorar; optimizar'])).toBe('correct')
  })
  it('marca erratas pequeñas como typo', () => {
    expect(checkAnswer('mejorr', ['mejorar'])).toBe('typo')
  })
  it('no da por buena una palabra corta distinta', () => {
    expect(checkAnswer('gato', ['pato'])).toBe('wrong')
  })
})

describe('closestAnswer / revealsAnswer', () => {
  it('elige la respuesta más parecida a lo escrito', () => {
    expect(closestAnswer('Compañro', ['pareja', 'compañero', 'socio'])).toBe('compañero')
  })
  it('detecta una pista que contiene la respuesta', () => {
    expect(revealsAnswer('viejo (persona), antiguo (cosa)', ['viejo', 'antiguo'])).toBe(true)
    expect(revealsAnswer('entidad financiera', ['banco'])).toBe(false)
  })
})
