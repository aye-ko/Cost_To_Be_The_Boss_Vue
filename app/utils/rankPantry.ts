import type { Ingredient } from '~/stores/pantry'

export function rankPantry(name: string, pantry: Ingredient[]): Ingredient[] {
  // The words she's looking for, in lowercase: "Bread FLOUR" → ['bread', 'flour']
  const words = name.toLowerCase().split(' ')

  // Does this pantry item share any word with the name?
  const matches = (item: Ingredient) =>
    item.name.toLowerCase().split(' ').some(w => words.includes(w))

  const top = pantry.filter(item => matches(item))    // items that match
  const rest = pantry.filter(item => !matches(item))   // items that don't
  return [...top, ...rest]
}