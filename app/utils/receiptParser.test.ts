import { describe, it, expect } from 'vitest'
import { parseReceipt } from './receiptParser'

describe('parseReceipt', () => {
  it('pairs a name line with the price line after it', () => {
    const lines = ['PRELZ CNMN RSN ALM CEREAL', '$7.99 FT']
    expect(parseReceipt(lines)).toEqual([{ name: "PRELZ CNMN RSN ALM CEREAL", price: 7.99}])
  })

  it('ignores weight lines that are not prices', () => {
    const lines = ['OG GARLIC', '$3.70 FT', 'Qty 0.53 1b @ $6.99/1b', 'Tare Weight 0.01 1b']
    expect(parseReceipt(lines)).toEqual([{ name: 'OG GARLIC', price: 3.70}])
  })

  it('stops at the subtotal', () => {
    const lines = ['WFM BRWN GRD A EGGS 18CT', '$8.49 FT', 'Subtotal:', '$51.44', 'Net Sales:', '$50.25']
    expect(parseReceipt(lines)).toEqual([{ name: 'WFM BRWN GRD A EGGS 18CT' , price: 8.49}])
  })

  it('uses the regular price when an item is on sale', () => {
    const lines = ['CUCAN GRLC MARINARA SAUCE', '$7.30 FT', 'Reg $8.49', 'Savings', '($1.19)']
    expect(parseReceipt(lines)).toEqual([{ name: 'CUCAN GRLC MARINARA SAUCE', price: 8.49 }])
  })
  
})

