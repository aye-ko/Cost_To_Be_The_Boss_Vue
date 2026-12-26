import { describe, it, expect } from 'vitest'
import { parseIngredientLine } from './parser'

describe('parseIngredientLine: the scanner dropped a leading "1"', () => {
    it('"cup granulated sugar" → 1 cup granulated sugar, flagged', () => {
        const r = parseIngredientLine('cup granulated sugar')
        expect(r.quantity).toBe(1)
        expect(r.unit).toBe('cup')
        expect(r.nameGuess).toBe('granulated sugar')
        expect(r.verdict).toBe('warning')
        expect(r.warnings).toContain('amount was missing, assumed 1')
    })

    it('"tsp. vanilla extract" → 1 teaspoon vanilla extract', () => {
        const r = parseIngredientLine('tsp. vanilla extract')
        expect(r.quantity).toBe(1)
        expect(r.unit).toBe('teaspoon')
        expect(r.nameGuess).toBe('vanilla extract')
    })

    it('"large egg" → 1 each, name "large egg"', () => {
        const r = parseIngredientLine('large egg')
        expect(r.quantity).toBe(1)
        expect(r.unit).toBe('each')
        expect(r.nameGuess).toBe('large egg')
        expect(r.verdict).toBe('warning')
    })

    it('still refuses a line that is just words: "salt to taste"', () => {
        expect(parseIngredientLine('salt to taste').verdict).toBe('refused')
    })

    it('does not change a normal line: "2 cups flour"', () => {
        const r = parseIngredientLine('2 cups flour')
        expect(r.quantity).toBe(2)
        expect(r.verdict).toBe('parsed')
        expect(r.warnings).toEqual([])
    })
})