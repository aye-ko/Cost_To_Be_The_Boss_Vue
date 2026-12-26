import { describe, it, expect } from 'vitest'
import { parseAmount } from './parseAmount'

describe('parseAmount', () => {
    it('reads plain numbers', () => {
        expect(parseAmount('2')).toBe(2)
        expect(parseAmount('1.5')).toBe(1.5)
    })
    it('reads slash fractions', () => {
        expect(parseAmount('1/2')).toBe(0.5)
        expect(parseAmount('3/4')).toBe(0.75)
    })
    it('reads mixed numbers', () => {
        expect(parseAmount('1 1/2')).toBe(1.5)
    })
    it('reads fraction symbols', () => {
        expect(parseAmount('½')).toBe(0.5)
        expect(parseAmount('1½')).toBe(1.5)
    })
    it('gives null for things that are not amounts', () => {
        expect(parseAmount('')).toBeNull()
        expect(parseAmount('abc')).toBeNull()
        expect(parseAmount('1/0')).toBeNull()
    })
})