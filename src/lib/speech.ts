/** Pronunciación con la voz del dispositivo. Elige la mejor voz disponible del acento pedido. */
let voices: SpeechSynthesisVoice[] = []
const refresh = () => (voices = speechSynthesis.getVoices())
if (typeof speechSynthesis !== 'undefined') {
  refresh()
  speechSynthesis.addEventListener?.('voiceschanged', refresh)
}

const pickVoice = (lang: string) => {
  const exact = voices.filter((v) => v.lang.replace('_', '-') === lang)
  const english = voices.filter((v) => v.lang.startsWith('en'))
  const pool = exact.length ? exact : english
  // Las voces "Natural"/"Neural"/"Google" suenan mucho mejor que las clásicas.
  return pool.find((v) => /natural|neural|google|premium|enhanced/i.test(v.name)) ?? pool[0]
}

export const canSpeak = () => typeof speechSynthesis !== 'undefined'

export const hasAccent = (lang: string) => voices.some((v) => v.lang.replace('_', '-') === lang)

export const speak = (text: string, lang = 'en-GB', rate = 0.95) => {
  if (!canSpeak()) return
  speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.lang = lang
  u.rate = rate
  const v = pickVoice(lang)
  if (v) u.voice = v
  speechSynthesis.speak(u)
}
