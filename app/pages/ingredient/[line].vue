<script setup lang="ts">
import { computed } from 'vue'
import { useRecipesStore } from '~/stores/recipes'

const route = useRoute()
const recipeStore = useRecipesStore()

// The number from the address: /ingredient/3 → 3
const index = Number(route.params.line)

// The scanned line at that position (undefined if it doesn't exist)
const line = computed(() => recipeStore.parsedResults[index])
</script>

<template>
  <div>
    <NuxtLink to="/review">← Review</NuxtLink>
    <h1>Ingredient</h1>
    <p v-if="!line" class="muted">This ingredient isn't in your list anymore.</p>
    <p v-else>{{ line.raw }}</p>
  </div>
</template>