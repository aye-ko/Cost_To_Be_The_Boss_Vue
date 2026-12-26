<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { useRecipesStore, type Recipe, type RecipeIngredient } from '~/stores/recipes'
import { useGlobalStore } from '~/stores/global'
import { priceRecipe } from '~/utils/pricing'
import { usePantryStore, type Ingredient } from '~/stores/pantry'

const recipeStore = useRecipesStore()
const pantryStore = usePantryStore()
const { hourlyWage, monthlyOverhead, monthlyHoursWorked } = storeToRefs(useGlobalStore())

// Price per serving for one saved recipe ('—' if it can't be priced yet)
function servingPrice(recipe: Recipe): string {
    const result = priceRecipe(recipe, pantryStore.ingredients, hourlyWage.value, monthlyOverhead.value, monthlyHoursWorked.value)
    return result.ok ? `$${result.servingPrice.toFixed(2)}` : '—'
}

// Edit: copy the saved recipe into the draft, then open Ingredient costs
function edit(recipe: Recipe) {
    recipeStore.parsedResults = recipe.ingredients.map((line: RecipeIngredient) => ({
        verdict: 'parsed' as const,
        quantity: line.quantity,
        unit: line.unit,
        nameGuess: pantryStore.ingredients.find((p: Ingredient) =>p.id === line.ingredientId)?.name ?? '',
        warnings: [],
        raw: ''
    }))
    // Each line now sits at position i, so link it to position i
    recipeStore.draftRecipeIngredients = recipe.ingredients.map((line: RecipeIngredient, i: number) => ({ ...line, lineIndex: i }))
    recipeStore.draftRecipeName = recipe.name
    recipeStore.draftRecipeServingsPerBatch = recipe.servingsPerBatch
    recipeStore.draftRecipeHoursPerBatch = recipe.hoursPerBatch
    recipeStore.draftRecipeProfitMargin = recipe.profitMargin
    recipeStore.draftRecipeBatchesPerMonth = recipe.batchesPerMonth
    navigateTo('/review')
}
</script>

<template>
    <div>
        <div class="top">
            <h1>My recipes</h1>
            <NuxtLink to="/add-recipe" class="btn btn-primary">New recipe</NuxtLink>
        </div>

        <p v-if="recipeStore.recipes.length === 0" class="muted">
            No recipes yet. Add one, and it shows up here once you save its price.
        </p>

        <ul v-else class="list">
            <li v-for="r in recipeStore.recipes" :key="r.id" class="row">
                <span class="name">{{ r.name }}</span>
                <span class="price">{{ servingPrice(r) }}<span class="muted small"> / serving</span></span>
                <button class="link" @click="edit(r)">Edit</button>
            </li>
        </ul>
    </div>
</template>

<style scoped>
.top {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
}

h1 {
    font-weight: 400;
    font-size: 40px;
    margin: 8px 0 16px;
}

.top .btn {
    text-decoration: none;
}

.small {
    font-size: 13px;
}

.list {
    list-style: none;
    margin: 0;
    padding: 0;
    background: var(--color-card);
    border: 1px solid var(--color-border);
    border-radius: var(--radius);
    overflow: hidden;
}

.row {
    display: grid;
    grid-template-columns: 1fr auto auto;
    align-items: center;
    gap: 16px;
    padding: 14px 16px;
    border-top: 1px solid var(--color-border);
}

.row:first-child {
    border-top: none;
}

.price {
    font-weight: 500;
    color: var(--color-accent);
}

.link {
    background: none;
    border: none;
    color: var(--color-accent);
    font: inherit;
    cursor: pointer;
    padding: 0;
}

@media (max-width: 640px) {
    h1 {
        font-size: 32px;
    }
}
</style>