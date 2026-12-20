import { describe, it, expect } from 'vitest'
import { parseReceipt } from './receiptParser'

describe('parseReceipt', () => {
  it('pairs a name line with the price line after it', () => {
    const lines = ['PRELZ CNMN RSN ALM CEREAL', '$7.99 FT']
    expect(parseReceipt(lines)).toEqual([{ name: "PRELZ CNMN RSN ALM CEREAL", price: 7.99}])
  })
})

