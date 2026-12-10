import { expect, test } from 'vitest'
import { checkAdmin } from './adminAuth'

// La contraseña buena no se escribe aquí a propósito: se comprueba a mano en el navegador.
test('rechaza credenciales vacías o equivocadas', async () => {
  expect(await checkAdmin('', '')).toBe(false)
  expect(await checkAdmin('admin', 'incorrecta')).toBe(false)
})
