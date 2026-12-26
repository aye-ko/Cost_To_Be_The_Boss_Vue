import { defineStore } from 'pinia'
import { ref, onMounted } from 'vue'

export interface Ingredient {
    id: number,
    name: string,
    quantity: number,
    unit: string,
    cost: number,
    densityName: string | null,
    label: string
}

export const usePantryStore = defineStore('pantry', () => {
    const ingredients = ref<Ingredient[]>([])


    function loadFromLocalStorage() {
        if (typeof window === 'undefined') {
            return null
        }
        const storedIngredients = localStorage.getItem('pantry-ingredients')

        if (storedIngredients === null) {
            return null

        } else {
            const items = JSON.parse(storedIngredients)
            return items.map((item: Ingredient) => ({
                ...item,
                densityName: item.densityName ?? null,
                label: item.label ?? ''
            }))
        }
    }

    function saveToLocalStorage() {
        if (typeof window === 'undefined') {
            return
        }
        localStorage.setItem('pantry-ingredients', JSON.stringify(ingredients.value))
    }



    onMounted(() => {
        const loaded = loadFromLocalStorage()
        if (loaded) {
            ingredients.value = loaded
        }
    })


    function addIngredient(name: string, quantity: number, unit: string, cost: number, densityName: string | null = null, label: string = ''): number {
        const id = Date.now() + Math.random()
        ingredients.value.push({ id, name: name.trim(), quantity, unit, cost, densityName, label })        
        saveToLocalStorage()
        return id
    }
    function removeIngredient(id: number) {
        // Remove from the array
        ingredients.value = ingredients.value.filter(ingredient => ingredient.id !== id)
        saveToLocalStorage()
    }
    function updateIngredient(id: number, name: string, quantity: number, unit: string, cost: number, densityName: string | null = null, label: string = '') {        
        const index = ingredients.value.findIndex(ingredient => ingredient.id === id)
        if (index !== -1) {
            ingredients.value[index] = {
                id,
                name: name.trim(),
                quantity,
                unit,
                cost,
                densityName,
                label
            }
            saveToLocalStorage()
        }
    }

    return {

        ingredients: ingredients,
        addIngredient,
        removeIngredient,
        updateIngredient

    }
})