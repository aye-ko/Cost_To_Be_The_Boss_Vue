import { describe, it, expect } from 'vitest'
import { rankPantry } from './rankPantry'

// Makes a quick pantry item; only the name matters for these tests
const item = (id: number, name: string) =>
    ({ id, name, quantity: 1, unit: 'cup', cost: 1, densityName: null })

describe('rankPantry', () => {
    it('puts items that share a word with the name on top', () => {
        const pantry = [item(1, 'Sugar'), item(2, 'KA bread flour'), item(3, 'Eggs')]
        const names = rankPantry('flour', pantry).map(i => i.name)
        expect(names).toEqual(['KA bread flour', 'Sugar', 'Eggs'])
    })

    it('changes nothing with items that do not exist', () => {
        const pantry = [item(1, 'sugar'), item(2, 'KA bread flour'), item(3, 'eggs')]
        const names = rankPantry('butter', pantry).map(i => i.name)
        expect(names).toEqual(['sugar', 'KA bread flour', 'eggs'])
    })

    it('puts items that share a word together at the top regardless of capitalization', () => {
        const pantry = [item(1, 'sugar'), item(2, 'KA bread flour'), item(3, 'eggs')]
        const names = rankPantry('FLOur', pantry).map(i => i.name)
        expect(names).toEqual(['KA bread flour', 'sugar', 'eggs'])
    })

})

