import { describe, it, expect } from 'vitest'
import { findPantryMatches } from '~/utils/findPantryMatches'
import type { Ingredient } from '~/stores/pantry'

const item = (id: number, name: string, label = ''): Ingredient =>
    ({ id, name, quantity: 5, unit: 'pound', cost: 4.99, densityName: null, label })

const pantry = [item(1, 'flour'), item(2, 'Sugar'), item(3, 'eggs'), item(4, 'flour', 'Costco')]

describe('findPantryMatches', () => {
    it('finds the item with the same name', () => {
        expect(findPantryMatches('sugar', pantry).map(i => i.id)).toEqual([2])
    })
    it('ignores case and extra spaces', () => {
        expect(findPantryMatches('  SUGAR ', pantry).map(i => i.id)).toEqual([2])
    })
    it('treats egg and eggs as the same', () => {
        expect(findPantryMatches('egg', pantry).map(i => i.id)).toEqual([3])
    })
    it('returns every match when she has several of one thing', () => {
        expect(findPantryMatches('flour', pantry).map(i => i.id)).toEqual([1, 4])
    })
    it('does not guess: a different name is no match', () => {
        expect(findPantryMatches('garam masala', pantry)).toEqual([])
        expect(findPantryMatches('bread flour', pantry)).toEqual([])
        expect(findPantryMatches('', pantry)).toEqual([])
    })
})