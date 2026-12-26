import type { Ingredient } from '~/stores/pantry'

// "  Eggs " → "egg": ignore case, extra spaces, and a plural "s"
function simplify(name: string): string {
    return name.trim().toLowerCase().replace(/\s+/g, ' ').replace(/s$/, '')
}

// Pantry items with the same name as this recipe line (several if she has labels, like Costco and organic)
export function findPantryMatches(name: string, pantry: Ingredient[]): Ingredient[] {
    const key = simplify(name)
    if (!key) return []
    return pantry.filter(item => simplify(item.name) === key)
}