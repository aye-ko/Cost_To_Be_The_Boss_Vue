import { convert } from './conversion'


export function canPrice(
  recipeUnit: string,
  pantryUnit: string,
  densityName: string | null,
  estimate: number | null | undefined
): boolean {
  if (typeof estimate === 'number') return true

  const result = convert(densityName, 1, recipeUnit, 1, pantryUnit)
  return result !== null
}