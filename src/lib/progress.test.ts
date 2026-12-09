import { describe, expect, it } from 'vitest'
import { emptyProgress, touchStreak, visibleStreak } from './progress'

describe('racha diaria', () => {
  const s0 = emptyProgress().streak
  it('empieza en 1 y sube al día siguiente', () => {
    const a = touchStreak(s0, '2026-01-01')
    const b = touchStreak(a, '2026-01-02')
    expect(b.current).toBe(2)
    expect(touchStreak(b, '2026-01-02').current).toBe(2)
  })
  it('se rompe si te saltas un día', () => {
    const a = touchStreak(touchStreak(s0, '2026-01-01'), '2026-01-02')
    expect(touchStreak(a, '2026-01-04').current).toBe(1)
    expect(visibleStreak(a, '2026-01-04')).toBe(0)
  })
  it('un protector salva un día perdido', () => {
    const a = { ...touchStreak(s0, '2026-01-01'), freezes: 1 }
    const b = touchStreak(a, '2026-01-03')
    expect(b.current).toBe(2)
    expect(b.freezes).toBe(0)
  })
})
