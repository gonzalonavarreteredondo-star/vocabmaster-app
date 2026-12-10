/** Destello verde (bien) o rojo (mal) con los XP ganados. Se quita solo; el estilo está en index.css. */
export const showResult = (ok: boolean, xp = 0) => {
  const flash = document.createElement('div')
  flash.className = `result-flash ${ok ? 'result-ok' : 'result-bad'}`
  // El resultado ya lo anuncia el propio ejercicio: esto es solo visual.
  flash.setAttribute('aria-hidden', 'true')
  const badge = document.createElement('span')
  badge.textContent = ok ? (xp > 0 ? `¡Bien! +${xp} XP` : '¡Bien!') : 'Mal'
  flash.append(badge)
  document.body.append(flash)
  setTimeout(() => flash.remove(), 900)
}
