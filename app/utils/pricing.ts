import type { Recipe, RecipeIngredient } from '~/stores/recipes'
import type { Ingredient } from '~/stores/pantry'
import { convert } from '~/utils/conversion'

// A line the app couldn't price, and why (in plain words she can act on)
export type UnpricedLine = { lineIndex: number | null, name: string, reason: string }

export type PricingResult =
    | { ok: true, batchPrice: number, servingPrice: number, unpriced: UnpricedLine[] }
    | { ok: false, error: string }

export function priceRecipe(
    recipe: Recipe,
    pantry: Ingredient[],
    hourlyWage: number | null,
    monthlyOverhead: number | null,
    monthlyHoursWorked: number | null
): PricingResult {

    if (hourlyWage === null) {
        return { ok: false, error: 'Hourly wage is required for pricing' }
    }
    if (monthlyOverhead === null) {
        return { ok: false, error: 'Monthly overhead is required for pricing' }
    }
    if (monthlyHoursWorked === null) {
        return { ok: false, error: 'Monthly hours worked is required for pricing' }
    }
    if (monthlyHoursWorked === 0) {
        return { ok: false, error: 'Monthly hours worked cannot be zero' }
    }

    // Price every line we can; skip and remember the ones we can't (one bad line never blocks the price)
    let totalIngredientCost = 0
    const unpriced: UnpricedLine[] = []

    for (const recipeIngredient of recipe.ingredients) {
        const line = priceIngredient(recipeIngredient, pantry)
        if (line.ok) {
            totalIngredientCost += line.cost
        } else {
            unpriced.push({ lineIndex: recipeIngredient.lineIndex, name: line.name, reason: line.reason })
        }
    }

    const laborCost = hourlyWage * recipe.hoursPerBatch
    const overheadForThisBatch = (monthlyOverhead / monthlyHoursWorked) * recipe.hoursPerBatch
    const totalCost = totalIngredientCost + laborCost + overheadForThisBatch
    const batchPrice = totalCost / (1 - recipe.profitMargin)
    const servingPrice = batchPrice / recipe.servingsPerBatch

    return { ok: true, batchPrice, servingPrice, unpriced }
}

// "cup" → "cups", "each" → "pieces" (for messages she reads)
function plural(unit: string): string {
    return unit === 'each' ? 'pieces' : `${unit}s`
}

export function priceIngredient(recipeIngredient: RecipeIngredient, pantry: Ingredient[]): { ok: true, cost: number } | { ok: false, name: string, reason: string } {

    const pantryIngredient = pantry.find(i => i.id === recipeIngredient.ingredientId)
    if (!pantryIngredient) {
        return { ok: false, name: 'An ingredient', reason: "isn't in your pantry anymore" }
    }

    const conversionResult = convert(pantryIngredient.densityName,
        recipeIngredient.quantity,
        recipeIngredient.unit,
        pantryIngredient.quantity,
        pantryIngredient.unit)

    if (conversionResult === null) {
        // Can't convert: use her estimate if she gave one
        if (typeof recipeIngredient.estimate === 'number') {
            return { ok: true, cost: recipeIngredient.estimate }
        }
        return {
            ok: false,
            name: pantryIngredient.name,
            reason: `is bought in ${plural(pantryIngredient.unit)} but the recipe uses ${plural(recipeIngredient.unit)}`
        }
    }

    const cost = (conversionResult.recipe_g / conversionResult.pantry_g) * pantryIngredient.cost
    return { ok: true, cost }
}
