import type { Ingredient } from '~/stores/pantry'

// Does this pantry item share any whole word with the name? ("flour" ↔ "KA bread flour")
export function sharesWord(name: string, item: Ingredient): boolean {
  const words = name.toLowerCase().split(' ')
  return item.name.toLowerCase().split(' ').some(w => words.includes(w))
}

// Her whole pantry, items that share a word with the name first
export function rankPantry(name: string, pantry: Ingredient[]): Ingredient[] {
  const top = pantry.filter(item => sharesWord(name, item))
  const rest = pantry.filter(item => !sharesWord(name, item))
  return [...top, ...rest]
}