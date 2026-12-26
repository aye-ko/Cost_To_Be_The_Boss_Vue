<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useRecipesStore } from '~/stores/recipes'
import { usePantryStore } from '~/stores/pantry'
import { units } from '~/utils/units'
import { rankPantry, sharesWord } from '~/utils/rankPantry'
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
  name.value = l.nameGuess ?? l.raw ?? ''
  quantity.value = l.quantity
  unit.value = l.unit ?? ''
}, { immediate: true })

// ---------- MIDDLE: PICK A PANTRY ITEM ----------

// Which pantry item she picked (its id), and the whole item
const pickedId = ref<number | null>(null)
const pickedItem = computed(() => pantryStore.ingredients.find(p => p.id === pickedId.value))

// Her pantry, likely matches on top
const rankedPantry = computed(() => rankPantry(name.value, pantryStore.ingredients))
// Show the pantry list only if something matches the name, or she already picked one
const hasMatch = computed(() => pantryStore.ingredients.some(p => sharesWord(name.value, p)))
const showList = computed(() => hasMatch.value || pickedId.value !== null)


// If she picked something last time, show it as picked
watch(existingLine, (r) => {
  pickedId.value = r?.ingredientId ?? null
}, { immediate: true })

// Tapping a pantry item picks it and autosaves
function pick(id: number) {
  pickedId.value = id
  saveLine()
}

// ---------- ADD TO PANTRY (an item she doesn't have yet) ----------

// Is the form open? And its own scratch paper
const showAdd = ref(false)
const newName = ref('')                         // her name for it, pre-filled from the top
const addQuery = ref('')                        // what's typed in the "closest match" search
const newDensityName = ref<string | null>(null) // set only when she picks a match
const newLabel = ref('')
const newQuantity = ref<number | null>(null)
const newUnit = ref('')
const newCost = ref<number | null>(null)
const addHint = ref('')

// Density suggestions, as she types
const addResults = computed(() => searchDensities(addQuery.value).slice(0, 8))
// The closest-match search follows the Name box as she types
watch(newName, (n) => { addQuery.value = n })
// Open the form: name and search start with the line's name
// (the unit stays empty on purpose: the bag's unit isn't the recipe's)
function openAdd() {
  newName.value = name.value
  addQuery.value = name.value
  newDensityName.value = null
  newLabel.value = ''
  newQuantity.value = null
  newUnit.value = ''
  newCost.value = null
  addHint.value = ''
  showAdd.value = true
}

// Nothing in her pantry matches: open the Add form right away (no list to read through)
watch([showList, line], () => {
  if (line.value && !showList.value && !showAdd.value) openAdd()
}, { immediate: true })

// Create the pantry item only when every box makes sense, then pick it
function addToPantry() {
  const qty = newQuantity.value
  const cost = newCost.value
  if (!newName.value.trim()) { addHint.value = 'Enter a name.'; return }
  if (typeof qty !== 'number' || qty <= 0) { addHint.value = 'Enter the package size.'; return }
  if (!newUnit.value) { addHint.value = 'Pick the package unit.'; return }
  if (typeof cost !== 'number' || cost <= 0) { addHint.value = 'Enter what you paid.'; return }

  const id = pantryStore.addIngredient(newName.value, qty, newUnit.value, cost, newDensityName.value, newLabel.value.trim())
  showAdd.value = false
  pick(id)   // picking it also opens the density question if the units still can't convert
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
  pantryStore.updateIngredient(p.id, p.name, p.quantity, p.unit, p.cost, densityName, p.label)  // pass label through so it isn't wiped
  changingDensity.value = false
}
// ---------- ESTIMATE: WHEN NOTHING IN THE DENSITY LIST FITS ----------

// Is the estimate box open? And its scratch paper
const showEstimate = ref(false)
const estimateInput = ref<number | null>(null)
const estimateHint = ref('')

// True when this line is priced by her estimate (it can't convert without it)
const usingEstimate = computed(() => {
  const p = pickedItem.value
  const est = existingLine.value?.estimate
  if (!p || typeof est !== 'number') return false
  return !canPrice(unit.value, p.unit, p.densityName, null)
})

function openEstimate() {
  estimateInput.value = existingLine.value?.estimate ?? null
  estimateHint.value = ''
  showEstimate.value = true
}

// Save her estimate on THIS recipe line (it only patches this recipe)
function saveEstimate() {
  const value = estimateInput.value
  if (typeof value !== 'number' || value <= 0) {
    estimateHint.value = 'Enter a dollar amount, like 0.25.'
    return
  }
  setEstimate(value)
  showEstimate.value = false
}

// Put an estimate on the linked recipe line (or clear it with null)
function setEstimate(value: number | null) {
  const pos = recipeStore.draftRecipeIngredients.findIndex(r => r.lineIndex === index)
  const r = recipeStore.draftRecipeIngredients[pos]
  if (!r) return
  recipeStore.draftRecipeIngredients[pos] = { ...r, estimate: value }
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
      <h2 v-if="showList">Which one is it?</h2>
      <ul v-if="showList" class="list">
        <li v-for="p in rankedPantry" :key="p.id">
          <button class="pick" :class="{ picked: p.id === pickedId }" @click="pick(p.id)">
            <span>{{ p.name }}<span v-if="p.label" class="muted"> · {{ p.label }}</span></span>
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

            <!-- ESTIMATE: only when nothing fits -->
            <button v-if="!showEstimate" class="link estimate-link" @click="openEstimate">
              Can't find it? Enter an estimate.
            </button>
            <div v-else class="estimate">
              <label>
                About how much does the {{ name }} in this recipe cost? ($)
                <input v-model.number="estimateInput" type="number" min="0" step="0.01" placeholder="0.25" />
              </label>
              <p v-if="estimateHint" class="warning small">{{ estimateHint }}</p>
              <div class="row-buttons">
                <button class="btn" @click="showEstimate = false">Cancel</button>
                <button class="btn btn-primary" @click="saveEstimate">Use estimate</button>
              </div>
            </div>
          </div>

          <!-- Priced by her estimate: say so, with a way to undo it -->
          <p v-if="p.id === pickedId && usingEstimate && !changingDensity" class="convert muted small">
            Using your estimate: ${{ existingLine?.estimate }}
            <button class="link" @click="setEstimate(null)">Change</button>
          </p>

          <!-- Once it can convert, say which density it uses, with a way to change it -->
          <p v-if="p.id === pickedId && p.densityName && !changingDensity" class="convert muted small">
            Converts using: {{ p.densityName }}
            <button class="link" @click="changingDensity = true">Change</button>
          </p>
        </li>
      </ul>

      <!-- ADD TO PANTRY: an item she doesn't have yet -->
      <button v-if="!showAdd && showList" class="link add-link" @click="openAdd">+ Add to pantry</button>

      <div v-if="showAdd" class="add-form">
        <h2>Add to pantry</h2>
        <p v-if="!showList" class="muted small">{{ name }} not in pantry. Add it. </p>

        <label>
          Name
          <input v-model="newName" />
        </label>

        <!-- Closest match: sets the density. Optional: skip it if nothing fits -->
        <label>Closest match (helps convert cups to pounds)</label>
        <div v-if="newDensityName" class="chosen">
          <span>✓ {{ newDensityName }}</span>
          <button class="link" @click="newDensityName = null">Change</button>
        </div>
        <template v-else>
          <input v-model="addQuery" />
          <ul v-if="addResults.length" class="list">
            <li v-for="d in addResults" :key="d.name">
              <button class="pick" @click="newDensityName = d.name">{{ d.name }}</button>
            </li>
          </ul>
          <p v-else class="muted small">No matches. That's okay, you can skip this.</p>
        </template>

        <label>
          Label (optional)
          <input v-model="newLabel" placeholder="organic, KA, Costco..." />
        </label>

        <div class="pair">
          <label>
            Package size
            <input v-model.number="newQuantity" type="number" min="0" step="any" />
          </label>
          <label>
            Unit
            <select v-model="newUnit">
              <option value="" disabled>Pick a unit</option>
              <option v-for="u in units" :key="u" :value="u">{{ u }}</option>
            </select>
          </label>
        </div>

        <label>
          What you paid ($)
          <input v-model.number="newCost" type="number" min="0" step="0.01" />
        </label>

        <p v-if="addHint" class="warning small">{{ addHint }}</p>
        <div class="row-buttons">
          <button v-if="showList" class="btn" @click="showAdd = false">Cancel</button> <button class="btn btn-primary"
            @click="addToPantry">Add to pantry</button>
        </div>
      </div>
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

.add-link {
  display: block;
  margin: 12px 0 0;
}

.add-form {
  margin-top: 16px;
  padding-top: 4px;
  border-top: 1px solid var(--color-border);
}

.chosen {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 8px 0;
}

.row-buttons {
  display: flex;
  gap: 12px;
  justify-content: flex-end;
  margin-top: 16px;
}

.estimate-link {
  display: block;
  margin: 12px 0 0;
}

.estimate {
  margin-top: 12px;
}
</style>