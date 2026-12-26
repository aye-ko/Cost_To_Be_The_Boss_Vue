<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useRecipesStore } from '~/stores/recipes'
import { usePantryStore } from '~/stores/pantry'
import { units } from '~/utils/units'
import { unitKind } from '~/utils/conversion'
import { priceIngredient } from '~/utils/pricing'
import { parseAmount } from '~/utils/parseAmount'
import { parseIngredientLine } from '~/utils/parser'
import { searchDensities } from '~/utils/searchDensities'
import { findPantryMatches } from '~/utils/findPantryMatches'

// Which scanned line this card is for (its position in the list)
const props = defineProps<{ index: number }>()

const recipeStore = useRecipesStore()
const pantryStore = usePantryStore()

const line = computed(() => recipeStore.parsedResults[props.index])
const recipeLine = computed(() => recipeStore.draftRecipeIngredients.find(r => r.lineIndex === props.index))
const linkedItem = computed(() =>
    recipeLine.value ? pantryStore.ingredients.find(p => p.id === recipeLine.value!.ingredientId) : undefined
)

// ---------- TOP ROW: amount, unit, name (from the recipe) ----------
const amountText = ref('')
const unit = ref('')
const name = ref('')
const hint = ref('')

watch(line, (l) => {
    if (!l) return
    amountText.value = l.quantity === null ? '' : String(Number(l.quantity.toFixed(3)))
    unit.value = l.unit ?? ''
    name.value = l.nameGuess ?? ''
}, { immediate: true })

// Save the top row, and link this line to a pantry item if we have one
function saveLine(ingredientId: number | null = recipeLine.value?.ingredientId ?? null) {
    const l = line.value
    if (!l) return
    const qty = parseAmount(amountText.value)
    if (qty === null || qty <= 0) { hint.value = 'Enter an amount, like 2 or 1/2.'; return }
    if (!name.value.trim() || !unit.value) { hint.value = 'Enter a name and pick a unit.'; return }
    hint.value = ''

    recipeStore.parsedResults[props.index] = {
        ...l, nameGuess: name.value.trim(), quantity: qty, unit: unit.value, verdict: 'parsed', warnings: []
    }
    if (ingredientId === null) return

    const updated = { ingredientId, quantity: qty, unit: unit.value, estimate: recipeLine.value?.estimate ?? null, lineIndex: props.index }
    const pos = recipeStore.draftRecipeIngredients.findIndex(r => r.lineIndex === props.index)
    if (pos === -1) recipeStore.draftRecipeIngredients.push(updated)
    else recipeStore.draftRecipeIngredients[pos] = updated
}

// ---------- PANTRY: link automatically when the name matches ----------
const matches = computed(() => findPantryMatches(name.value, pantryStore.ingredients))

watch(matches, (m) => {
    const first = m[0]
    if (!recipeLine.value && first) saveLine(first.id)
}, { immediate: true })

// She has several (like Costco flour and organic flour): let her pick among those only
function pickMatch(event: Event) {
    saveLine(Number((event.target as HTMLSelectElement).value))
}

// ---------- PACKAGE: what she paid, and how much was in it ----------
const costText = ref('')
const sizeText = ref('')
const packUnit = ref('')
const densityName = ref<string | null>(null)

// Fill the boxes from her pantry item (zero typing when she's bought it before)
watch(linkedItem, (item) => {
    if (!item) return
    costText.value = String(item.cost)
    sizeText.value = String(item.quantity)
    packUnit.value = item.unit
    densityName.value = item.densityName
}, { immediate: true })

// Density only matters between cups and pounds (volume ↔ weight)
const needsDensity = computed(() => {
    const a = unitKind(unit.value)
    const b = unitKind(packUnit.value)
    return (a === 'volume' && b === 'weight') || (a === 'weight' && b === 'volume')
})

// Save the package to her pantry: update it, or add it the first time
function savePackage() {
    const cost = parseAmount(costText.value.replace('$', ''))
    const size = parseAmount(sizeText.value)
    if (cost === null || cost <= 0 || size === null || size <= 0 || !packUnit.value) return

    if (needsDensity.value && !densityName.value) {
        densityName.value = searchDensities(name.value)[0]?.name ?? null   // best guess; she can change it
    }

    const item = linkedItem.value
    if (item) {
        pantryStore.updateIngredient(item.id, item.name, size, packUnit.value, cost, densityName.value, item.label)
    } else {
        const id = pantryStore.addIngredient(name.value, size, packUnit.value, cost, densityName.value)
        saveLine(id)
    }
}

// ---------- DENSITY: picked for her, with Change ----------
const changingDensity = ref(false)
const densityQuery = ref('')
const densityResults = computed(() => searchDensities(densityQuery.value).slice(0, 6))

function openDensity() {
    densityQuery.value = name.value
    changingDensity.value = true
}
function pickDensity(n: string) {
    densityName.value = n
    changingDensity.value = false
    savePackage()
}

// ---------- THIS LINE'S PRICE ----------
const linePrice = computed(() => {
    const r = recipeLine.value
    if (!r) return null
    const result = priceIngredient(r, pantryStore.ingredients)
    return result.ok ? result.cost : null
})

// Linked but no price: say why, so a "—" is never a mystery
const whyNoPrice = computed(() => {
    const r = recipeLine.value
    if (!r || needsDensity.value && !densityName.value) return ''   // the density line already explains it
    const result = priceIngredient(r, pantryStore.ingredients)
    return result.ok ? '' : `${name.value} ${result.reason}. Check the unit.`
})

// ---------- COULD NOT READ: retype it ----------
const retype = ref('')
function reread() {
    const result = parseIngredientLine(retype.value)
    if (result.verdict === 'refused') {
        hint.value = 'Still can\'t read it. Try like: 2 cups flour'
        return
    }
    hint.value = ''
    recipeStore.parsedResults[props.index] = result
}
</script>

<template>
    <div v-if="line" class="card ingredient">
        <!-- Could not read: one box to retype it -->
        <template v-if="line.verdict === 'refused'">
            <p class="small warning">{{ line.raw ? `Couldn't read: "${line.raw}"` : 'New ingredient' }}</p>
            <input v-model="retype" placeholder="Type it like: 2 cups flour" @keyup.enter="reread" @change="reread" />
            <p v-if="hint" class="warning small">{{ hint }}</p>
        </template>

        <template v-else>
            <!-- Top row: from the recipe -->
            <div class="top-row">
                <input v-model="amountText" class="amount" inputmode="decimal" @change="saveLine()" />
                <select v-model="unit" class="unit" @change="saveLine()">
                    <option value="" disabled>unit</option>
                    <option v-for="u in units" :key="u" :value="u">{{ u }}</option>
                </select>
                <input v-model="name" class="name" @change="saveLine()" />
                <span class="price" :class="{ muted: linePrice === null }">
                    {{ linePrice === null ? '—' : `$${linePrice.toFixed(2)}` }}
                </span>
            </div>
            <p v-if="hint" class="warning small">{{ hint }}</p>
            <p v-else-if="whyNoPrice" class="warning small">{{ whyNoPrice }}</p>
            <p v-else-if="!recipeLine" class="muted small">Enter the package cost and size to price this.</p>

            <!-- Several pantry items with this name: pick among those only -->
            <label v-if="matches.length > 1" class="field">
                Which one?
                <select :value="recipeLine?.ingredientId" @change="pickMatch">
                    <option v-for="m in matches" :key="m.id" :value="m.id">{{ m.name }}{{ m.label ? ` · ${m.label}` : ''
                        }}</option>
                </select>
            </label>

            <!-- Package: what she paid -->
            <div class="package">
                <label class="field">
                    Package cost ($)
                    <input v-model="costText" inputmode="decimal" placeholder="4.99" @change="savePackage" />
                </label>
                <label class="field">
                    Package size
                    <span class="size">
                        <input v-model="sizeText" inputmode="decimal" placeholder="5" @change="savePackage" />
                        <select v-model="packUnit" @change="savePackage">
                            <option value="" disabled>unit</option>
                            <option v-for="u in units" :key="u" :value="u">{{ u }}</option>
                        </select>
                    </span>
                </label>
            </div>

            <!-- Density: only when cups meet pounds -->
            <div v-if="needsDensity" class="density small">
                <template v-if="!changingDensity">
                    <span v-if="densityName" class="muted">Density: {{ densityName }}</span>
                    <span v-else class="warning">Pick what this is closest to so we can convert {{ unit }}s to {{
                        packUnit }}s.</span>
                    <button class="link" @click="openDensity">{{ densityName ? 'Change' : 'Pick' }}</button>
                </template>
                <template v-else>
                    <input v-model="densityQuery" placeholder="Search, like: bread flour" />
                    <ul v-if="densityResults.length" class="list">
                        <li v-for="d in densityResults" :key="d.name">
                            <button class="pick" @click="pickDensity(d.name)">{{ d.name }}</button>
                        </li>
                    </ul>
                    <p v-else class="muted">No matches.</p>
                    <button class="link" @click="changingDensity = false">Cancel</button>
                </template>
            </div>
        </template>
    </div>
</template>

<style scoped>
.ingredient {
    margin-top: 12px;
}

.small {
    font-size: 13px;
}

.top-row {
    display: grid;
    grid-template-columns: 64px 110px 1fr auto;
    gap: 8px;
    align-items: center;
}

.name {
    font-weight: 500;
}

.price {
    font-weight: 500;
    color: var(--color-accent);
    min-width: 56px;
    text-align: right;
}

.package {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 12px;
}

.field {
    display: block;
    margin-top: 12px;
    font-size: 13px;
}

.size {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
}

.density {
    margin-top: 12px;
}

.density input {
    margin: 8px 0;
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
    display: block;
    width: 100%;
    padding: 10px 12px;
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

.link {
    background: none;
    border: none;
    color: var(--color-accent);
    font: inherit;
    cursor: pointer;
    padding: 0;
    margin-left: 8px;
}

@media (max-width: 640px) {
    .top-row {
        grid-template-columns: 56px 96px 1fr;
    }

    .price {
        grid-column: 1 / -1;
        text-align: left;
    }
}
</style>