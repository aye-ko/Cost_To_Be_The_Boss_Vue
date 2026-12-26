<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRecipesStore } from '~/stores/recipes'
import { usePantryStore } from '~/stores/pantry'
import { priceIngredient } from '~/utils/pricing'

const recipeStore = useRecipesStore()
const pantryStore = usePantryStore()

const showMissing = ref(false)
const showClear = ref(false)

// A line is priced when it's linked to a pantry item AND the math works
function isPriced(index: number) {
  const r = recipeStore.draftRecipeIngredients.find(d => d.lineIndex === index)
  return !!r && priceIngredient(r, pantryStore.ingredients).ok
}

const totalCount = computed(() => recipeStore.parsedResults.length)
const pricedCount = computed(() => recipeStore.parsedResults.filter((_, i) => isPriced(i)).length)

// Every line without a price, and why, in words she can act on
const missing = computed(() => recipeStore.parsedResults.flatMap((l, i) => {
  if (l.verdict === 'refused') return [{ i, name: l.raw || 'A new line', why: "couldn't be read. Type it in." }]
  const r = recipeStore.draftRecipeIngredients.find(d => d.lineIndex === i)
  const name = l.nameGuess ?? l.raw
  if (!r) return [{ i, name, why: 'needs a package cost and size.' }]
  const result = priceIngredient(r, pantryStore.ingredients)
  if (result.ok) return []
  return [{ i, name, why: `${result.reason}. Check the unit or pick a density.` }]
}))
const remaining = computed(() => missing.value.length)

// A blank line at the bottom for anything the scan missed
function addIngredient() {
  recipeStore.parsedResults.push({ verdict: 'refused', unit: null, nameGuess: null, quantity: null, warnings: [], raw: '' })
}

function goNext() {
  if (remaining.value > 0) showMissing.value = true
  else navigateTo('/recipe-details')
}

function continueAnyway() {
  showMissing.value = false
  navigateTo('/recipe-details')
}

function clearAll() {
  recipeStore.parsedResults = []
  recipeStore.draftRecipeIngredients = []
  showClear.value = false
  navigateTo('/add-recipe')
}
</script>

<template>
  <div>
    <div class="top">
      <h1>Ingredient costs</h1>
      <button class="link" @click="showClear = true">Clear all</button>
    </div>
    <p class="status">{{ pricedCount }} of {{ totalCount }} priced</p>
    <p class="muted small">Compare with your recipe. Lines can go missing.</p>

    <p v-if="totalCount === 0" class="muted">
      No ingredients yet. <NuxtLink to="/add-recipe" class="accent">Add a recipe</NuxtLink>
    </p>

    <IngredientCostCard v-for="(_, i) in recipeStore.parsedResults" :key="i" :index="i" />

    <button class="link add" @click="addIngredient">+ Add an ingredient</button>

    <div class="actions">
      <button class="btn btn-primary" @click="goNext">Next: Recipe details</button>
    </div>

    <!-- Missing prices warning -->
    <div v-if="showMissing" class="overlay" @click.self="showMissing = false">
      <div class="card dialog">
        <p>{{ remaining }} ingredient{{ remaining === 1 ? ' still needs' : 's still need' }} a price. Your price will be
          too low without {{ remaining === 1 ? 'it' : 'them' }}.</p>
        <ul class="missing">
          <li v-for="m in missing" :key="m.i"><strong>{{ m.name }}</strong> {{ m.why }}</li>
        </ul>
        <div class="row-buttons">
          <button class="btn btn-primary" @click="showMissing = false">Finish ingredients</button>
          <button class="btn" @click="continueAnyway">Continue anyway</button>
        </div>
      </div>
    </div>

    <!-- Clear all confirmation -->
    <div v-if="showClear" class="overlay" @click.self="showClear = false">
      <div class="card dialog">
        <p>Clear all ingredients? You'll start over with a new recipe.</p>
        <div class="row-buttons">
          <button class="btn btn-primary" @click="showClear = false">Keep ingredients</button>
          <button class="btn" @click="clearAll">Clear all</button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.top {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 12px;
}

h1 {
  font-weight: 400;
  font-size: 40px;
  margin: 8px 0;
}

.status {
  font-weight: 500;
  margin: 0;
}

.small {
  font-size: 13px;
}

.accent {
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

.add {
  display: block;
  margin-top: 16px;
}

.actions {
  display: flex;
  justify-content: flex-end;
  margin-top: 24px;
}

.overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.6);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  z-index: 10;
}

.dialog {
  max-width: 440px;
}

.missing {
  margin: 12px 0 0;
  padding-left: 18px;
  font-size: 14px;
}

.missing li {
  margin-top: 6px;
}

.row-buttons {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
  justify-content: flex-end;
  margin-top: 16px;
}

@media (max-width: 640px) {
  h1 {
    font-size: 32px;
  }
}
</style>