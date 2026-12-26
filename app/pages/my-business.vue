<script setup lang="ts">
import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import { useGlobalStore } from '~/stores/global'

const route = useRoute()
const globalStore = useGlobalStore()
const { hourlyWage, monthlyOverhead, monthlyHoursWorked } = storeToRefs(globalStore)

// Did she come here on the way to a price? (/my-business?next=price)
const fromPricing = computed(() => route.query.next === 'price')

const ready = computed(() =>
    typeof hourlyWage.value === 'number' && hourlyWage.value >= 0 &&
    typeof monthlyOverhead.value === 'number' && monthlyOverhead.value >= 0 &&
    typeof monthlyHoursWorked.value === 'number' && monthlyHoursWorked.value > 0
)

function save() {
    if (!ready.value) return
    globalStore.saveToLocalStorage()
    if (fromPricing.value) navigateTo('/price')
}
</script>

<template>
    <div>
        <h1>{{ fromPricing ? 'Business basics' : 'My business' }}</h1>
        <p class="muted small">Saved for every recipe. You only need to fill these in once.</p>

        <div class="card">
            <label>
                What you pay yourself per hour ($)
                <input v-model.number="hourlyWage" type="number" min="0" step="0.5" />
            </label>
            <label>
                Monthly costs, like utilities and packaging ($)
                <input v-model.number="monthlyOverhead" type="number" min="0" />
            </label>
            <label>
                Hours you work in a month
                <input v-model.number="monthlyHoursWorked" type="number" min="1" />
            </label>
        </div>

        <div class="actions">
            <p v-if="!ready" class="muted small">Fill in every box.</p>
            <button class="btn btn-primary" :disabled="!ready" @click="save">
                {{ fromPricing ? 'Calculate price' : 'Save' }}
            </button>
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

.actions {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 8px;
    margin-top: 24px;
}
</style>