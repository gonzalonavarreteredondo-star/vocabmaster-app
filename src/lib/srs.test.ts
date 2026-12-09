import { describe, expect, it } from 'vitest'
import { gradeFor, isDue, Rating, review } from './srs'

describe('srs', () => {
  it('un fallo hace que la palabra vuelva pronto', () => {
    const now = new Date('2026-01-01T10:00:00Z')
    const c = review(undefined, Rating.Again, now)
    expect(c.due - now.getTime()).toBeLessThan(15 * 60_000)
  })
  it('aciertos seguidos alargan el intervalo', () => {
    let now = new Date('2026-01-01T10:00:00Z')
    let c = review(undefined, Rating.Good, now)
    const gaps: number[] = []
    for (let i = 0; i < 4; i++) {
      now = new Date(c.due)
      const next = review(c, Rating.Good, now)
      gaps.push(next.due - now.getTime())
      c = next
    }
    expect(gaps[3]).toBeGreaterThan(gaps[1])
    expect(isDue(c, now.getTime())).toBe(false)
  })
  it('producir vale más que reconocer', () => {
    expect(gradeFor('correct', 'produce')).toBe(Rating.Easy)
    expect(gradeFor('correct', 'recognize')).toBe(Rating.Good)
  })
})
