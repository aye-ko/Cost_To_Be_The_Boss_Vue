<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useRecipesStore } from '~/stores/recipes'
import { units } from '~/utils/units'

const route = useRoute()
const recipeStore = useRecipesStore()

// The number from the address: /ingredient/3 → 3
const index = Number(route.params.line)

// The scanned line at that position (undefined if it doesn't exist)
const line = computed(() => recipeStore.parsedResults[index])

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

// Copy the scratch paper onto the final form, but only if it makes sense
function saveLine() {
  const l = line.value
  if (!l) return
  if (typeof quantity.value !== 'number' || quantity.value <= 0) {
    hint.value = 'Enter an amount.'
    return
  }
  if (!name.value.trim() || !unit.value) {
    hint.value = 'Enter a name and pick a unit.'
    return
  }
  hint.value = ''
  recipeStore.parsedResults[index] = {
    ...l,
    nameGuess: name.value.trim(),
    quantity: quantity.value,
    unit: unit.value,
    verdict: 'parsed',
    warnings: []
  }
}
</script>

<template>
  <div>
    <NuxtLink to="/review" class="back">← Review</NuxtLink>
    <h1>Ingredient</h1>

    <p v-if="!line" class="muted">This ingredient isn't in your list anymore.</p>

    <div v-else class="card">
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
    </div>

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

.small {
  font-size: 13px;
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

.actions { 
  display: flex; 
  justify-content: flex-end; 
  margin-top: 24px; 
  }
</style>