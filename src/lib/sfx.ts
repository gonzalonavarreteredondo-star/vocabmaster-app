/** Sonidos cortos generados (sin archivos). */
let ctx: AudioContext | null = null
const tone = (freqs: number[], dur = 0.09) => {
  ctx ??= new AudioContext()
  const t0 = ctx.currentTime
  freqs.forEach((f, i) => {
    const o = ctx!.createOscillator()
    const g = ctx!.createGain()
    o.type = 'triangle'
    o.frequency.value = f
    g.gain.setValueAtTime(0.0001, t0 + i * dur)
    g.gain.exponentialRampToValueAtTime(0.12, t0 + i * dur + 0.01)
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + (i + 1) * dur)
    o.connect(g).connect(ctx!.destination)
    o.start(t0 + i * dur)
    o.stop(t0 + (i + 1) * dur + 0.02)
  })
}
export const sfx = {
  correct: () => tone([660, 880]),
  wrong: () => tone([220, 180], 0.12),
  done: () => tone([523, 659, 784, 1047], 0.1),
}
