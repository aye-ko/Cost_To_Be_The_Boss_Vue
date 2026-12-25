<script setup lang="ts">
import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import { useRecipesStore, type Recipe } from '~/stores/recipes'
import { usePantryStore } from '~/stores/pantry'
import { useGlobalStore } from '~/stores/global'
import { priceRecipe } from '~/utils/pricing'

const recipeStore = useRecipesStore()
const pantryStore = usePantryStore()
const globalStore = useGlobalStore()
const { hourlyWage, monthlyOverhead, monthlyHoursWorked } = storeToRefs(globalStore)

// Build a recipe from the draft she's working on
const recipe = computed<Recipe>(() => ({
  id: 0,
  name: recipeStore.draftRecipeName,
  servingsPerBatch: recipeStore.draftRecipeServingsPerBatch,
  hoursPerBatch: recipeStore.draftRecipeHoursPerBatch,
  profitMargin: recipeStore.draftRecipeProfitMargin,
  batchesPerMonth: recipeStore.draftRecipeBatchesPerMonth,
  ingredients: recipeStore.draftRecipeIngredients
}))

// The tested math does all the work
const result = computed(() =>
  priceRecipe(recipe.value, pantryStore.ingredients, hourlyWage.value, monthlyOverhead.value, monthlyHoursWorked.value)
)

// Scanned lines that never got linked to a pantry item: they're NOT in this price
const missing = computed(() =>
  recipeStore.parsedResults.filter((_, i) =>
    !recipeStore.draftRecipeIngredients.some(r => r.lineIndex === i)
  ).length
)

const money = (n: number) => `$${n.toFixed(2)}`
</script>

<template>
  <div>
    <NuxtLink to="/recipe-details" class="back">← Recipe details</NuxtLink>
    <h1>{{ recipe.name || 'Your price' }}</h1>

    <div v-if="result.ok" class="card">
      <p class="muted small">Charge per serving</p>
      <p class="big">{{ money(result.servingPrice) }}</p>
      <p class="muted">{{ money(result.batchPrice) }} per batch of {{ recipe.servingsPerBatch }}</p>
    </div>

    <div v-else class="card">
      <p class="warning">We couldn't price this yet.</p>
      <p class="small">{{ result.error }}</p>
    </div>

    <p v-if="missing > 0" class="warning small note">
      {{ missing }} ingredient{{ missing === 1 ? '' : 's' }} still need{{ missing === 1 ? 's' : '' }} a price,
      so this price is too low.
      <NuxtLink to="/review" class="accent">Finish ingredients</NuxtLink>
    </p>
  </div>
</template>

<style scoped>
.back { color: var(--color-accent); text-decoration: none; }
h1 { font-weight: 400; font-size: 40px; margin: 8px 0 16px; }
.small { font-size: 13px; }
.big { font-size: 48px; font-weight: 500; margin: 4px 0; color: var(--color-accent); }
.accent { color: var(--color-accent); }
.note { margin-top: 16px; }
</style>