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

// The tested math does all the work (lines it can't price are skipped and listed, never blocking)
const result = computed(() =>
  priceRecipe(recipe.value, pantryStore.ingredients, hourlyWage.value, monthlyOverhead.value, monthlyHoursWorked.value)
)

// Everything NOT in this price, so she can fix it:
// 1) scanned lines she never linked to a pantry item
const notLinked = computed(() =>
  recipeStore.parsedResults
    .map((r, index) => ({ index, name: r.nameGuess || r.raw }))
    .filter(r => !recipeStore.draftRecipeIngredients.some(d => d.lineIndex === r.index))
)
// 2) linked lines the math couldn't price (units don't convert, item gone)
const notPriced = computed(() => (result.value.ok ? result.value.unpriced : []))

const missingCount = computed(() => notLinked.value.length + notPriced.value.length)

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
      <NuxtLink to="/my-business" class="accent">Check your business basics</NuxtLink>
    </div>

    <!-- What's missing from the price, each one a tap away from being fixed -->
    <div v-if="missingCount > 0" class="card missing">
      <p class="warning">
        {{ missingCount }} ingredient{{ missingCount === 1 ? " isn't" : "s aren't" }} in this price yet,
        so it's too low.
      </p>
      <ul class="list">
        <li v-for="m in notLinked" :key="'l' + m.index">
          <NuxtLink :to="`/ingredient/${m.index}`" class="row">
            <span>{{ m.name }}</span>
            <span class="muted small">needs a price ›</span>
          </NuxtLink>
        </li>
        <li v-for="(u, i) in notPriced" :key="'p' + i">
          <NuxtLink v-if="u.lineIndex !== null" :to="`/ingredient/${u.lineIndex}`" class="row">
            <span>{{ u.name }}</span>
            <span class="muted small">{{ u.reason }} ›</span>
          </NuxtLink>
          <span v-else class="row">
            <span>{{ u.name }}</span>
            <span class="muted small">{{ u.reason }}</span>
          </span>
        </li>
      </ul>
    </div>
  </div>
</template>

<style scoped>
.back {
  color: var(--color-accent);
  text-decoration: none;
}

h1 {
  font-weight: 400;
  font-size: 40px;
  margin: 8px 0 16px;
}

.small {
  font-size: 13px;
}

.big {
  font-size: 48px;
  font-weight: 500;
  margin: 4px 0;
  color: var(--color-accent);
}

.accent {
  color: var(--color-accent);
}

.missing {
  margin-top: 16px;
}

.list {
  list-style: none;
  margin: 12px 0 0;
  padding: 0;
}

.row {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 0;
  border-top: 1px solid var(--color-border);
  color: inherit;
  text-decoration: none;
}
</style>