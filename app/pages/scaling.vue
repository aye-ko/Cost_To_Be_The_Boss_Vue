<script setup lang="ts">
import { scaleRecipe } from '~/utils/scaleRecipe'
import { useRecipesStore, type Recipe, type RecipeIngredient } from '~/stores/recipes'
import { usePantryStore, type Ingredient } from '~/stores/pantry'

const recipeStore = useRecipesStore()
const pantryStore = usePantryStore()

const selectedRecipeId = ref<number | null>(null)
const numberOfCustomers = ref<number | null>(null)
const scalingAnswer = ref<{ batches: number, ingredients: RecipeIngredient[] } | null>(null)
const warningMessage = ref<string | null>(null)

function ingredientName(id: number) {
    return pantryStore.ingredients.find((i: Ingredient) => i.id === id)?.name ?? 'An ingredient'
}

// 2.5000001 → "2.5", 20 → "20"
function amount(n: number) {
    return String(Number(n.toFixed(2)))
}

function scaleCalculator() {
    if (numberOfCustomers.value != null && numberOfCustomers.value > 0 && selectedRecipeId.value != null) {
        const recipe = recipeStore.recipes.find((r: Recipe) => r.id === selectedRecipeId.value)
        if (recipe != null) {
            warningMessage.value = null
            scalingAnswer.value = scaleRecipe(numberOfCustomers.value, recipe)
        }
    } else {
        scalingAnswer.value = null
        warningMessage.value = 'Pick a recipe and enter how many customers.'
    }
}
</script>

<template>
    <div>
        <h1>Batch planner</h1>
        <p class="muted small">How much to make, and what to buy, for the customers you expect.</p>

        <p v-if="recipeStore.recipes.length === 0" class="muted">
            No saved recipes yet. Price a recipe and tap Save recipe, and it shows up here.
        </p>

        <div v-else class="card">
            <label>
                Recipe
                <select v-model="selectedRecipeId">
                    <option :value="null" disabled>Pick a recipe</option>
                    <option v-for="recipe in recipeStore.recipes" :key="recipe.id" :value="recipe.id">{{ recipe.name }}
                    </option>
                </select>
            </label>

            <label>
                Expected customers
                <input v-model.number="numberOfCustomers" type="number" min="1" inputmode="numeric" placeholder="200"
                    @keyup.enter="scaleCalculator" />
            </label>

            <p v-if="warningMessage" class="warning small">{{ warningMessage }}</p>

            <div class="actions">
                <button class="btn btn-primary" @click="scaleCalculator">Calculate</button>
            </div>
        </div>

        <div v-if="scalingAnswer" class="card result">
            <p class="muted small">Make</p>
            <p class="big">{{ scalingAnswer.batches }} batch{{ scalingAnswer.batches === 1 ? '' : 'es' }}</p>

            <p class="muted small">You'll need</p>
            <ul class="list">
                <li v-for="row in scalingAnswer.ingredients" :key="row.ingredientId" class="row">
                    <span>{{ ingredientName(row.ingredientId) }}</span>
                    <span class="qty">{{ amount(row.quantity) }} {{ row.unit }}</span>
                </li>
            </ul>
        </div>
    </div>
</template>

<style scoped>
h1 {
    font-weight: 400;
    font-size: 40px;
    margin: 8px 0 8px;
}

.small {
    font-size: 13px;
}

label {
    display: block;
    margin-top: 12px;
}

label:first-child {
    margin-top: 0;
}

.actions {
    display: flex;
    justify-content: flex-end;
    margin-top: 16px;
}

.result {
    margin-top: 16px;
}

.big {
    font-size: 40px;
    font-weight: 500;
    margin: 4px 0 16px;
    color: var(--color-accent);
}

.list {
    list-style: none;
    margin: 8px 0 0;
    padding: 0;
}

.row {
    display: flex;
    justify-content: space-between;
    gap: 12px;
    padding: 10px 0;
    border-top: 1px solid var(--color-border);
}

.qty {
    font-weight: 500;
}

@media (max-width: 640px) {
    h1 {
        font-size: 32px;
    }

    .big {
        font-size: 32px;
    }
}
</style>