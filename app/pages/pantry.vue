<script setup lang="ts">
import { usePantryStore, type Ingredient } from '~/stores/pantry'
import { useRecipesStore, type Recipe } from '~/stores/recipes'
import { units } from '~/utils/units'
import { parseAmount } from '~/utils/parseAmount'
import { searchDensities } from '~/utils/searchDensities'
import { findPantryMatches } from '~/utils/findPantryMatches'

const pantryStore = usePantryStore()
const recipeStore = useRecipesStore()

// How many saved recipes use this item (so she can't delete one a recipe needs)
function usedIn(item: Ingredient): number {
    return recipeStore.recipes.filter((r: Recipe) => r.ingredients.some(line => line.ingredientId === item.id)).length
}

// ---------- EDIT ONE ITEM ----------
const editingId = ref<number | null>(null)
const costText = ref('')
const sizeText = ref('')
const unit = ref('')
const hint = ref('')

function startEdit(item: Ingredient) {
    editingId.value = item.id
    costText.value = String(item.cost)
    sizeText.value = String(item.quantity)
    unit.value = item.unit
    hint.value = ''
}

function saveEdit(item: Ingredient) {
    const cost = parseAmount(costText.value.replace('$', ''))
    const size = parseAmount(sizeText.value)
    if (cost === null || cost <= 0 || size === null || size <= 0 || !unit.value) {
        hint.value = 'Enter what you paid, the package size, and its unit.'
        return
    }
    // Pass densityName and label through, or they'd be wiped
    pantryStore.updateIngredient(item.id, item.name, size, unit.value, cost, item.densityName, item.label)
    editingId.value = null
}

// ---------- ADD AN ITEM ----------
const adding = ref(false)
const newName = ref('')
const newLabel = ref('')
const newCost = ref('')
const newSize = ref('')
const newUnit = ref('')
const addHint = ref('')

function openAdd() {
    newName.value = ''; newLabel.value = ''; newCost.value = ''; newSize.value = ''; newUnit.value = ''; addHint.value = ''
    adding.value = true
}

function addItem() {
    const name = newName.value.trim()
    const cost = parseAmount(newCost.value.replace('$', ''))
    const size = parseAmount(newSize.value)
    if (!name) { addHint.value = 'Enter a name.'; return }
    if (cost === null || cost <= 0 || size === null || size <= 0 || !newUnit.value) {
        addHint.value = 'Enter what you paid, the package size, and its unit.'
        return
    }
    // Same name and label already here? Edit that one instead of making a copy
    const label = newLabel.value.trim()
    if (findPantryMatches(name, pantryStore.ingredients).some(i => i.label.toLowerCase() === label.toLowerCase())) {
        addHint.value = `${name} is already in your pantry. Edit it below, or add a label (like Costco) to keep both.`
        return
    }
    // Best density guess, so cups ↔ pounds works later; she can change it on the recipe card
    const densityName = searchDensities(name)[0]?.name ?? null
    pantryStore.addIngredient(name, size, newUnit.value, cost, densityName, label)
    adding.value = false
}

function remove(item: Ingredient) {
    pantryStore.removeIngredient(item.id)
}
</script>

<template>
    <div>
        <h1>Pantry</h1>
        <p class="muted small">What you paid for each ingredient. Change a price here and every recipe that uses it
            updates.</p>

        <button v-if="!adding" class="btn btn-primary add-btn" @click="openAdd">+ Add ingredient</button>

        <div v-else class="card add-form">
            <label>Name<input v-model="newName" placeholder="flour" /></label>
            <label>Label (optional)<input v-model="newLabel" placeholder="Costco, organic..." /></label>
            <div class="fields">
                <label>Package cost ($)<input v-model="newCost" inputmode="decimal" placeholder="4.99" /></label>
                <label>Package size<input v-model="newSize" inputmode="decimal" placeholder="5" /></label>
                <label>Unit
                    <select v-model="newUnit">
                        <option value="" disabled>unit</option>
                        <option v-for="u in units" :key="u" :value="u">{{ u }}</option>
                    </select>
                </label>
            </div>
            <p v-if="addHint" class="warning small">{{ addHint }}</p>
            <div class="buttons">
                <span class="spacer" />
                <button class="btn" @click="adding = false">Cancel</button>
                <button class="btn btn-primary" @click="addItem">Add</button>
            </div>
        </div>

        <p v-if="pantryStore.ingredients.length === 0" class="muted">
            Nothing here yet. Add what you buy, or it's added when you price a recipe.
        </p>

        <ul v-else class="list">
            <li v-for="item in pantryStore.ingredients" :key="item.id" class="item">
                <!-- Normal view -->
                <div v-if="editingId !== item.id" class="row">
                    <span class="name">
                        {{ item.name }}<span v-if="item.label" class="muted"> · {{ item.label }}</span>
                        <span class="muted small block">
                            {{ item.quantity }} {{ item.unit }} for ${{ item.cost.toFixed(2) }}
                            <span v-if="usedIn(item)"> · in {{ usedIn(item) }} recipe{{ usedIn(item) === 1 ? '' : 's'
                                }}</span>
                        </span>
                    </span>
                    <button class="link" @click="startEdit(item)">Edit</button>
                </div>

                <!-- Editing -->
                <div v-else>
                    <p class="name">{{ item.name }}</p>
                    <div class="fields">
                        <label>Package cost ($)<input v-model="costText" inputmode="decimal" /></label>
                        <label>Package size<input v-model="sizeText" inputmode="decimal" /></label>
                        <label>Unit
                            <select v-model="unit">
                                <option v-for="u in units" :key="u" :value="u">{{ u }}</option>
                            </select>
                        </label>
                    </div>
                    <p v-if="hint" class="warning small">{{ hint }}</p>
                    <div class="buttons">
                        <button v-if="usedIn(item) === 0" class="link danger" @click="remove(item)">Delete</button>
                        <span v-else class="muted small">Used in a recipe, so it can't be deleted.</span>
                        <span class="spacer" />
                        <button class="btn" @click="editingId = null">Cancel</button>
                        <button class="btn btn-primary" @click="saveEdit(item)">Save</button>
                    </div>
                </div>
            </li>
        </ul>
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

.block {
    display: block;
    margin-top: 2px;
}

.list {
    list-style: none;
    margin: 16px 0 0;
    padding: 0;
    background: var(--color-card);
    border: 1px solid var(--color-border);
    border-radius: var(--radius);
    overflow: hidden;
}

.item {
    padding: 14px 16px;
    border-top: 1px solid var(--color-border);
}

.item:first-child {
    border-top: none;
}

.row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
}

.name {
    font-weight: 500;
    margin: 0;
}

.fields {
    display: grid;
    grid-template-columns: 1fr 1fr 1fr;
    gap: 12px;
    margin-top: 8px;
}

.fields label {
    font-size: 13px;
}

.buttons {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-top: 12px;
}

.spacer {
    flex: 1;
}

.link {
    background: none;
    border: none;
    color: var(--color-accent);
    font: inherit;
    cursor: pointer;
    padding: 0;
}

.add-btn {
    margin-top: 16px;
}

.add-form {
    margin-top: 16px;
}

.add-form label {
    display: block;
    margin-top: 8px;
    font-size: 13px;
}

.danger {
    color: var(--color-warning, #e5a04b);
}

@media (max-width: 640px) {
    h1 {
        font-size: 32px;
    }

    .fields {
        grid-template-columns: 1fr 1fr;
    }
}
</style>