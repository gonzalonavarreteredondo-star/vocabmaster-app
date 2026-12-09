import type { ChoiceQuestion } from '../../../types'

/** Pregunta de opción única: `correct` es el índice de la opción buena. */
export const choice = (
  id: string,
  prompt: string,
  options: string[],
  correct: number,
  explain: string,
): ChoiceQuestion => ({ id, prompt, options, correct: [correct], explain })
