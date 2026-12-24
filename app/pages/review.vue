<template>
  <div>
    <div class="top">
      <h1>Review ingredients</h1>
      <button class="link" @click="showClear = true">Clear all</button>
    </div>
    <p class="status">{{ doneCount }} of {{ totalCount }} ingredients done</p>
    <p class="muted small">Compare with your recipe. Lines can go missing.</p>

    <p v-if="totalCount === 0" class="muted">
      No ingredients yet. <NuxtLink to="/add-recipe" class="accent">Add a recipe</NuxtLink>
    </p>

    <!-- Could not read: shown first, because these need her attention -->
    <section v-if="couldNotRead.length">
      <h2>Could not read ({{ couldNotRead.length }})</h2>
      <ul class="list">
        <li v-for="row in couldNotRead" :key="row.index" class="row">
          <span>{{ row.result.raw }}</span>
          <button class="btn small-btn" @click="openRow(row.index)">Fix</button>
        </li>
      </ul>
    </section>

    <!-- Needs a price: the work -->
    <section v-if="needsPrice.length">
      <h2>Needs a price ({{ needsPrice.length }})</h2>
      <ul class="list">
        <li v-for="row in needsPrice" :key="row.index" class="row tappable" @click="openRow(row.index)">
          <span>{{ describe(row.result) }}</span>
          <span class="muted small">Needs price</span>
        </li>
      </ul>
    </section>

    <!-- Done: tucked away, still tappable -->
    <section v-if="done.length">
      <button class="section-toggle" @click="showDone = !showDone">
        <h2>Done ({{ done.length }})</h2>
        <span>{{ showDone ? '−' : '+' }}</span>
      </button>
      <ul v-if="showDone" class="list">
        <li v-for="row in done" :key="row.index" class="row tappable" @click="openRow(row.index)">
          <span>{{ describe(row.result) }}</span>
          <span class="accent small">✓ {{ row.pantryName }}</span>
        </li>
      </ul>
    </section>

    <div class="actions">
      <button class="btn btn-primary" @click="goNext">Next: Recipe details</button>
    </div>

    <!-- Missing prices warning -->
    <div v-if="showMissing" class="overlay" @click.self="showMissing = false">
      <div class="card dialog">
        <p>{{ missingMessage }} Your price will be too low without them.</p>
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

<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRecipesStore } from '~/stores/recipes'
import { usePantryStore } from '~/stores/pantry'
import { matchPantry } from '~/utils/matchPantry'
import type { ParseResult } from '~/utils/parser'

const recipeStore = useRecipesStore()
const pantryStore = usePantryStore()

const showDone = ref(false)
const showMissing = ref(false)
const showClear = ref(false)

// Every scanned line, remembering its original position
const rows = computed(() =>
  recipeStore.parsedResults.map((result, index) => ({ result, index }))
)

// A line is "done" when it matches a pantry item that's already in this recipe's draft
function pantryItemFor(result: ParseResult) {
  const id = matchPantry(result.nameGuess ?? '', pantryStore.ingredients)
  if (id === null) return undefined
  const inDraft = recipeStore.draftRecipeIngredients.some(r => r.ingredientId === id)
  if (!inDraft) return undefined
  return pantryStore.ingredients.find(i => i.id === id)
}

const couldNotRead = computed(() => rows.value.filter(r => r.result.verdict === 'refused'))
const readable = computed(() => rows.value.filter(r => r.result.verdict !== 'refused'))
const done = computed(() =>
  readable.value
    .map(r => ({ ...r, pantryName: pantryItemFor(r.result)?.name }))
    .filter(r => r.pantryName)
)
const needsPrice = computed(() => readable.value.filter(r => !pantryItemFor(r.result)))

const totalCount = computed(() => rows.value.length)
const doneCount = computed(() => done.value.length)
const remaining = computed(() => totalCount.value - doneCount.value)
const missingMessage = computed(() =>
  remaining.value === 1
    ? '1 ingredient still needs a price.'
    : `${remaining.value} ingredients still need a price.`
)

// "0.3333333333333333 cup cashews" → "0.33 cup cashews"
function describe(result: ParseResult) {
  const qty = typeof result.quantity === 'number' ? Number(result.quantity.toFixed(2)) : result.quantity
  return [qty, result.unit, result.nameGuess].filter(v => v !== null && v !== undefined && v !== '').join(' ')
}

function openRow(_index: number) {
  // TEMPORARY: the Ingredient page isn't built yet; the old page handles adding to pantry
  navigateTo('/recipes')
}

function goNext() {
  if (remaining.value > 0) showMissing.value = true
  else navigateTo('/recipes') // TEMPORARY: until Recipe details is built
}

function continueAnyway() {
  showMissing.value = false
  navigateTo('/recipes') // TEMPORARY: until Recipe details is built
}

function clearAll() {
  recipeStore.parsedResults = []
  recipeStore.draftRecipeIngredients = []
  showClear.value = false
  navigateTo('/add-recipe')
}
</script>

<style scoped>
.top { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; }
h1 { font-weight: 400; font-size: 40px; margin: 8px 0; }
h2 { font-size: 16px; font-weight: 500; margin: 24px 0 8px; }
.status { font-weight: 500; margin: 0; }
.small { font-size: 13px; }
.accent { color: var(--color-accent); }
.list { list-style: none; margin: 0; padding: 0; background: var(--color-card); border: 1px solid var(--color-border); border-radius: var(--radius); overflow: hidden; }
.row { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 14px 16px; border-top: 1px solid var(--color-border); }
.row:first-child { border-top: none; }
.tappable { cursor: pointer; }
.tappable:hover { background: #252a26; }
.small-btn { padding: 6px 12px; font-size: 13px; color: var(--color-accent); }
.section-toggle { display: flex; justify-content: space-between; align-items: center; width: 100%; background: none; border: none; color: inherit; font: inherit; padding: 0; cursor: pointer; }
.actions { display: flex; justify-content: flex-end; margin-top: 24px; }
.link { background: none; border: none; color: var(--color-accent); font: inherit; cursor: pointer; padding: 0; }
.overlay { position: fixed; inset: 0; background: rgba(0, 0, 0, 0.6); display: flex; align-items: center; justify-content: center; padding: 20px; z-index: 10; }
.dialog { max-width: 440px; }
.row-buttons { display: flex; gap: 12px; flex-wrap: wrap; justify-content: flex-end; margin-top: 16px; }
@media (max-width: 640px) { h1 { font-size: 32px; } }
</style>