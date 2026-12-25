<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useRecipesStore } from '~/stores/recipes'
import { usePantryStore } from '~/stores/pantry'
import { units } from '~/utils/units'
import { rankPantry } from '~/utils/rankPantry'
import { canPrice } from '~/utils/canPrice'
import { searchDensities } from '~/utils/searchDensities'

const route = useRoute()
const recipeStore = useRecipesStore()
const pantryStore = usePantryStore()

// ---------- WHICH LINE IS THIS? ----------

// The number from the address: /ingredient/3 → 3
const index = Number(route.params.line)

// The scanned line at that position (undefined if it doesn't exist)
const line = computed(() => recipeStore.parsedResults[index])

// The recipe line already linked to this scanned line (if she picked before)
const existingLine = computed(() =>
  recipeStore.draftRecipeIngredients.find(r => r.lineIndex === index)
)

// ---------- TOP: NAME, AMOUNT, UNIT ----------

// Her scratch paper: the boxes edit these copies, not the store
const name = ref('')
const quantity = ref<number | null>(null)
const unit = ref('')
const hint = ref('')

// When the scanned line is available, copy it onto the scratch paper
watch(line, (l) => {
  if (!l) return
  name.value = l.nameGuess ?? ''
  quantity.value = l.quantity
  unit.value = l.unit ?? ''
}, { immediate: true })

// ---------- MIDDLE: PICK A PANTRY ITEM ----------

// Which pantry item she picked (its id), and the whole item
const pickedId = ref<number | null>(null)
const pickedItem = computed(() => pantryStore.ingredients.find(p => p.id === pickedId.value))

// Her pantry, likely matches on top
const rankedPantry = computed(() => rankPantry(name.value, pantryStore.ingredients))

// If she picked something last time, show it as picked
watch(existingLine, (r) => {
  pickedId.value = r?.ingredientId ?? null
}, { immediate: true })

// Tapping a pantry item picks it and autosaves
function pick(id: number) {
  pickedId.value = id
  saveLine()
}

// ---------- DENSITY: ONLY WHEN THE UNITS CAN'T CONVERT ----------

// True when she picked an item but the app can't convert the units yet
const needsDensity = computed(() => {
  const p = pickedItem.value
  if (!p || !unit.value) return false
  return !canPrice(unit.value, p.unit, p.densityName, existingLine.value?.estimate)
})

// True while she's changing a density she already picked
const changingDensity = ref(false)

// The density search box starts with the ingredient's name
const densityQuery = ref('')
watch(name, (n) => { densityQuery.value = n }, { immediate: true })
const densityResults = computed(() => searchDensities(densityQuery.value).slice(0, 8))

// Picking a density saves it on the PANTRY item, so it works in every recipe
function pickDensity(densityName: string) {
  const p = pickedItem.value
  if (!p) return
  pantryStore.updateIngredient(p.id, p.name, p.quantity, p.unit, p.cost, densityName)
  changingDensity.value = false
}

// ---------- AUTOSAVE ----------

// Copy the scratch paper onto the final form, but only if it makes sense
function saveLine() {
  const l = line.value
  const qty = quantity.value
  if (!l) return
  if (typeof qty !== 'number' || qty <= 0) {
    hint.value = 'Enter an amount.'
    return
  }
  if (!name.value.trim() || !unit.value) {
    hint.value = 'Enter a name and pick a unit.'
    return
  }
  hint.value = ''

  // Update the scanned line (what Review shows)
  recipeStore.parsedResults[index] = {
    ...l,
    nameGuess: name.value.trim(),
    quantity: qty,
    unit: unit.value,
    verdict: 'parsed',
    warnings: []
  }

  // No pantry item picked yet → no recipe line to save
  if (pickedId.value === null) return

  // Upsert the recipe line linked to this scanned line
  const recipeLine = {
    ingredientId: pickedId.value,
    quantity: qty,
    unit: unit.value,
    estimate: existingLine.value?.estimate ?? null,
    lineIndex: index
  }
  const pos = recipeStore.draftRecipeIngredients.findIndex(r => r.lineIndex === index)
  if (pos === -1) recipeStore.draftRecipeIngredients.push(recipeLine)   // create
  else recipeStore.draftRecipeIngredients[pos] = recipeLine             // update
}
</script>

<template>
  <div>
    <NuxtLink to="/review" class="back">← Review</NuxtLink>
    <h1>Ingredient</h1>

    <p v-if="!line" class="muted">This ingredient isn't in your list anymore.</p>

    <div v-else class="card">
      <!-- TOP: name, amount, unit -->
      <p class="muted small">From your recipe: {{ line.raw }}</p>

      <label>
        Name
        <input v-model="name" @change="saveLine" />
      </label>

      <div class="pair">
        <label>
          Amount
          <input v-model.number="quantity" type="number" min="0" step="any" @change="saveLine" />
        </label>
        <label>
          Unit
          <select v-model="unit" @change="saveLine">
            <option value="" disabled>Pick a unit</option>
            <option v-for="u in units" :key="u" :value="u">{{ u }}</option>
          </select>
        </label>
      </div>

      <p v-if="hint" class="warning small">{{ hint }}</p>

      <!-- MIDDLE: pick one of her pantry items -->
      <h2>Which one is it?</h2>
      <p v-if="rankedPantry.length === 0" class="muted small">Your pantry is empty.</p>
      <ul v-else class="list">
        <li v-for="p in rankedPantry" :key="p.id">
          <button class="pick" :class="{ picked: p.id === pickedId }" @click="pick(p.id)">
            <span>{{ p.name }}</span>
            <span class="muted small">{{ p.quantity }} {{ p.unit }} · ${{ p.cost }}</span>
            <span v-if="p.id === pickedId" class="accent">✓</span>
          </button>

          <!-- DENSITY SEARCH: opens under the picked row when the units can't convert, or when she taps Change -->
          <div v-if="p.id === pickedId && (needsDensity || changingDensity)" class="convert">
            <p class="small">
              Your recipe uses {{ unit }}, but {{ p.name }} is in {{ p.unit }}.
              Which one is it closest to?
            </p>
            <input v-model="densityQuery" placeholder="Search, like: bread flour" />
            <ul v-if="densityResults.length" class="list">
              <li v-for="d in densityResults" :key="d.name">
                <button class="pick" @click="pickDensity(d.name)">{{ d.name }}</button>
              </li>
            </ul>
            <p v-else class="muted small">No matches.</p>
          </div>

          <!-- Once it can convert, say which density it uses, with a way to change it -->
          <p v-if="p.id === pickedId && p.densityName && !changingDensity" class="convert muted small">
            Converts using: {{ p.densityName }}
            <button class="link" @click="changingDensity = true">Change</button>
          </p>
        </li>
      </ul>
    </div>

    <!-- BOTTOM: back to Review (everything is already saved) -->
    <div v-if="line" class="actions">
      <NuxtLink to="/review" class="btn btn-primary">Done</NuxtLink>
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

h2 {
  font-size: 16px;
  font-weight: 500;
  margin: 24px 0 8px;
}

.small {
  font-size: 13px;
}

.accent {
  color: var(--color-accent);
}

label {
  display: block;
  margin-top: 12px;
}

.pair {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.list {
  list-style: none;
  margin: 0;
  padding: 0;
  border: 1px solid var(--color-border);
  border-radius: var(--radius);
  overflow: hidden;
}

.pick {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  width: 100%;
  padding: 14px 16px;
  background: none;
  border: none;
  border-top: 1px solid var(--color-border);
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
}

li:first-child .pick {
  border-top: none;
}

.pick.picked {
  background: #252a26;
  box-shadow: inset 3px 0 0 var(--color-accent);
}

.convert {
  padding: 12px 16px 16px;
  background: #252a26;
}

.convert input {
  margin: 8px 0;
}

.link {
  background: none;
  border: none;
  color: var(--color-accent);
  font: inherit;
  cursor: pointer;
  padding: 0;
  margin-left: 8px;
}

.actions {
  display: flex;
  justify-content: flex-end;
  margin-top: 24px;
}

.actions .btn {
  text-decoration: none;
}
</style>
