# Spiki — arquitectura y reglas

App web (PWA) para que hispanohablantes de cualquier edad y nivel aprendan inglés.
Vite + React 19 + TypeScript + Tailwind v4 + React Router 8 + Supabase. Se publica en Vercel.

## Carpetas

```
src/
  config.ts            nombre de la app, Supabase, constantes
  types.ts             tipos compartidos (Word, ChoiceQuestion, RephrasingItem...)
  index.css            tokens de diseño "Cuaderno vivo" y clases .card .btn .chip .mark .hand .paper-ruled
  app/                 proveedores globales y layout  (NO tocar salvo el coordinador)
    auth.tsx           useAuth(): session, profile, userId ('guest' sin cuenta), refreshProfile, signOut
    progress.tsx       useProgress(): progress, todayXp, streak, recordReview(wordId, grade, xp), addXp(xp), clearMistake(id)
    settings.tsx       useSettings(): settings {level, direction, dark, sound, accent, speechRate, newPerDay, topics}, update(patch)
    AppShell.tsx       barra lateral (escritorio) / barra inferior (móvil)
  lib/                 lógica pura y testeada (NO tocar salvo el coordinador)
    answer.ts          checkAnswer(input, accepted[]) -> 'correct' | 'typo' | 'wrong'
    srs.ts             FSRS: review(), gradeFor(outcome, 'recognize'|'produce'), isDue(), isLearned(), Rating, State
    progress.ts        tipos ProgressState, todayKey()
    words.ts           loadIndex(), loadLevel(level), loadUpTo(level), loadAll()  -> Word[]
    speech.ts          speak(text, lang, rate), canSpeak(), hasAccent(lang)
    sfx.ts             sfx.correct() / sfx.wrong() / sfx.done()
    supabase.ts        cliente `supabase`
  components/          Logo.tsx
  features/<seccion>/  cada sección es dueña de su carpeta
legacy-v1/             app antigua, solo como referencia de contenido y comportamiento
supabase/              migraciones SQL
public/words/          banco de palabras: index.json + A1.json … C2.json
```

## Rutas

| Ruta | Archivo | Barra de navegación |
|---|---|---|
| `/` | features/home/HomePage.tsx | sí |
| `/palabras` | features/words/WordsPage.tsx | sí |
| `/practica/*` | features/practice/PracticeHub.tsx (sub-rutas propias con `<Routes>`) | sí |
| `/clases`, `/clases/:classId` | features/classes/ | sí |
| `/perfil` | features/profile/ProfilePage.tsx | sí |
| `/aprender?mode=&level=&topic=&source=` | features/study/StudyPage.tsx | no (pantalla completa) |
| `/entrar` | features/auth/AuthPage.tsx | no |
| `/bienvenida` | features/onboarding/OnboardingPage.tsx | no |

Cada página exporta un componente con nombre (`export const StudyPage = () => …`), sin `export default`.

## Diseño "Cuaderno vivo"

- Papel cálido, tinta azul marino, colores de subrayador. Títulos en Fraunces (`font-display`), texto en Figtree, anotaciones a mano en Caveat (`.hand`).
- Usa SOLO los tokens: `bg-paper bg-paper-2 bg-paper-3 border-rule text-ink text-ink-soft text-ink-faint bg-mark-yellow bg-mark-green bg-mark-pink bg-mark-blue bg-mark-orange text-ok text-bad`. Nada de `indigo`, `violet`, degradados ni glassmorphism.
- Componentes base: `.card` (hoja), `.btn` + `.btn-primary` / `.btn-mark` / `.btn-ghost`, `.chip`, `.mark` (subrayado fosforito; cambia el color con `style={{'--mark':'var(--color-mark-green)'}}`), `.paper-ruled` (renglones).
- Acierto = subrayado verde + texto `text-ok`. Error = tachado/rodeado en boli rojo `text-bad` con la corrección escrita a mano (`.hand`). Nunca solo color: añade icono o texto.
- Iconos de `lucide-react`. Emojis solo como decoración puntual (temas), nunca como iconos de botones.
- Tono de los textos: cercano, claro, de tú, en español de España, sin grandilocuencia ("✨ Laboratorio adaptativo" NO). Microcopy honesto.

## Móvil primero (la queja nº 1 de los usuarios)

- Diseña a 375 px de ancho y luego amplía con `md:`. Botones de al menos 48 px de alto (`min-h-12`).
- Las respuestas se pulsan con el pulgar: opciones en columna a ancho completo en móvil.
- Inputs con `font-size >= 16px` (`text-base`) para que iOS no haga zoom. `autoCapitalize="off" autoCorrect="off" spellCheck={false}` en respuestas en inglés.
- Pantallas de estudio a pantalla completa con `min-h-dvh`, botón de acción fijo abajo respetando `env(safe-area-inset-bottom)`.
- Nada de `hover` como única forma de descubrir algo.

## Accesibilidad

Botones reales (`<button>`), nunca `div onClick`. Modales con `role="dialog"` `aria-modal` y cierre con Esc. Feedback de respuesta en una región `aria-live="polite"`. Atajos de teclado en escritorio (1-4, Enter, Espacio) sin quitar los botones.

## Seguridad

- Nunca `dangerouslySetInnerHTML` con datos de usuario. React escapa el texto: úsalo.
- Nada de PINs, emails ni roles en el cliente. Los permisos los decide Supabase (RLS). `profile.role === 'admin'` solo para mostrar u ocultar botones.
- Los XP se suman con `addXp()` / `recordReview()`: el servidor (función `award_xp`) los valida. No escribas `profiles.xp` directamente.

## Corrección de respuestas

Toda respuesta abierta usa `checkAnswer(input, accepted)`. Cada ejercicio debe aceptar TODAS las respuestas válidas razonables (sinónimos, contracciones `don't`/`do not`, orden alternativo...). La v1 solo aceptaba una y era la segunda queja de los usuarios. 'typo' cuenta como acierto pero se muestra la forma correcta.

## Calidad

- `const` + funciones flecha, exports con nombre, `type` en vez de `interface`, sin `any`.
- Componentes pequeños; la lógica en hooks (`useXxx`) o funciones puras dentro de la carpeta de la sección.
- Antes de terminar: `npx tsc -b` sin errores en TUS archivos y `npm run build` correcto.
