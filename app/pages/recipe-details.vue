<script setup lang="ts">
import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import { useRecipesStore } from '~/stores/recipes'
import { useGlobalStore } from '~/stores/global'

const recipeStore = useRecipesStore()
const globalStore = useGlobalStore()

// The recipe she's working on (already saved in the store as a draft)
const {
  draftRecipeName,
  draftRecipeServingsPerBatch,
  draftRecipeHoursPerBatch,
  draftRecipeProfitMargin
} = storeToRefs(recipeStore)
const { hourlyWage, monthlyOverhead, monthlyHoursWorked } = storeToRefs(globalStore)

// She thinks in percent (30), the math uses a fraction (0.30)
const profitPercent = computed({
  get: () => Math.round(draftRecipeProfitMargin.value * 100),
  set: (v: number) => { draftRecipeProfitMargin.value = (Number(v) || 0) / 100 }
})

// Everything this page needs, and sensible
const ready = computed(() =>
  draftRecipeName.value.trim() !== '' &&
  draftRecipeServingsPerBatch.value > 0 &&
  draftRecipeHoursPerBatch.value > 0 &&
  draftRecipeProfitMargin.value >= 0 && draftRecipeProfitMargin.value < 1
)

// First time only: business basics are missing, so stop there on the way to the price
const businessMissing = computed(() =>
  hourlyWage.value === null || monthlyOverhead.value === null || !monthlyHoursWorked.value
)

function calculate() {
  if (!ready.value) return
  navigateTo(businessMissing.value ? '/my-business?next=price' : '/price')
}
</script>

<template>
  <div>
    <NuxtLink to="/review" class="back">← Review</NuxtLink>
    <h1>Recipe details</h1>

    <div class="card">
      <label>
        Recipe name
        <input v-model="draftRecipeName" placeholder="Like: Chocolate chip cookies" />
      </label>

      <div class="pair">
        <label>
          Servings per batch
          <input v-model.number="draftRecipeServingsPerBatch" type="number" min="1" />
        </label>
        <label>
          Hours per batch
          <input v-model.number="draftRecipeHoursPerBatch" type="number" min="0" step="0.25" />
        </label>
      </div>

      <label>
        Profit (%)
        <input v-model.number="profitPercent" type="number" min="0" max="99" />
      </label>
    </div>

    <div class="actions">
      <p v-if="!ready" class="muted small">Fill in every box to see your price.</p>
      <button class="btn btn-primary" :disabled="!ready" @click="calculate">Calculate price</button>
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
  flex-direction: column;
  align-items: flex-end;
  gap: 8px;
  margin-top: 24px;
}
</style>