import { describe, it, expect } from 'vitest'
import { searchDensities } from './searchDensities'

describe('searchDensities', () => {
    it('puts the override first: flour → Wheat, flour, white', () => {
        const names = searchDensities('flour').map(d => d.name)
        expect(names[0]).toBe('Wheat, flour, white')
    })

    it('puts the override first regardless of letter case: SUGAr -> Sugar, white', () => {
        const names = searchDensities('SUGAr').map(d => d.name)
        expect(names[0]).toBe('Sugar, white')
    })

    it('does nothing when there is no density', () => {
        const names = searchDensities('cumin').map(d => d.name)
        expect(names).toEqual([])
    })

    it('suggests while she is still typing: buck → buckwheat', () => {
        const names = searchDensities('buck').map(d => d.name)
        expect(names).toContain('Buckwheat Flour')
    })

})