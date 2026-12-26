<template>
    <div>
        <h3>Scaling Calculator</h3>
        <p>Calculate how much ingredients needed to feed x amount of customers</p>
    </div>

    <div>
        <select v-model="selectedRecipeId">
            <option :value="null"> Select a recipe </option>
            <option v-for="recipe in recipeStore.recipes" :key="recipe.id" :value="recipe.id">
                {{ recipe.name }}
            </option>
        </select>
    </div>

    <div>
        <label for="expected-customers">Expected customers: </label>
        <input id="expected-customers" type="number" v-model.number="numberOfCustomers" min="1"
            placeholder="Expected Number of Customers">
    </div>

    <div>
        <button @click="scaleCalculator">Calculate</button>
    </div>

    <p v-if="warningMessage != null"> {{ warningMessage }} </p>





    <div v-if="scalingAnswer != null">
        <p>Make {{ scalingAnswer.batches }} batches</p>
        <ul>
            <li v-for="row in scalingAnswer.ingredients" :key="row.ingredientId">
                {{ ingredientName(row.ingredientId) }}: {{ row.quantity }} {{ row.unit }}
            </li>
        </ul>
    </div>


</template>

<script setup lang="ts">
import { ref } from 'vue'
import { scaleRecipe } from '~/utils/scaleRecipe'
import { useRecipesStore, type RecipeIngredient } from '~/stores/recipes'
import { usePantryStore } from '~/stores/pantry'

const recipeStore = useRecipesStore()
const selectedRecipeId = ref<number | null>(null)
const numberOfCustomers = ref<number | null>(null)
const scalingAnswer = ref<{ batches: number, ingredients: RecipeIngredient[] } | null>(null)
const pantryStore = usePantryStore()
const warningMessage = ref<string | null>(null)

function ingredientName(id: number) {
    return pantryStore.ingredients.find(i => i.id === id)?.name
}
function scaleCalculator() {
    if (numberOfCustomers.value != null && numberOfCustomers.value > 0 && selectedRecipeId.value != null) {

        const recipe = recipeStore.recipes.find(r => r.id === selectedRecipeId.value)
        if (recipe != null) {
            warningMessage.value = null
            scalingAnswer.value = scaleRecipe(numberOfCustomers.value, recipe)
        }
    }
    else {
        scalingAnswer.value = null
        warningMessage.value = "Make sure customers and recipes are not empty"
    }
}


</script>