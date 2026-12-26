import { describe, it, expect } from 'vitest'
import { canPrice } from './canPrice'

describe('canPrice', () => {
  it('eggs: same kind of unit, no density needed', () => {
    expect(canPrice('each', 'each', null, null)).toBe(true)
  })

  it('flour: different kind of unit, density needed', () => {
    expect(canPrice('cup', 'pound', 'Wheat, flour, white', null)).toBe(true)
  })

  it('cumin different kind of unit, density needed', () => {
    expect(canPrice('cup', 'ounce', null, null)).toBe(false)
  })

  it('cumin different kind of unit, no density', () => {
    expect(canPrice('tablespoon', 'ounce', null, 0.15)).toBe(true)
  })

  it('cumin: old saved line with no estimate field → cannot price', () => {
    expect(canPrice('tablespoon', 'ounce', null, undefined)).toBe(false)
  })



})