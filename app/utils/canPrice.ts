import { convert } from './conversion'

export function canPrice(
  recipeUnit: string,
  pantryUnit: string,
  densityName: string | null,
  estimate: number | null
): boolean {
  if (estimate !== null) return true

  const result = convert(densityName, 1, recipeUnit, 1, pantryUnit)
  return result !== null
}