export interface ReceiptItem {
    name: string
    price: number
}

const pricePattern = /^\$(\d+\.\d{2})/


export function parseReceipt(lines: string[]): ReceiptItem[] {
    const items: ReceiptItem[] = []

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i]
        const prev = lines[i - 1]
        
        if (line === undefined || prev === undefined) continue

        if (line.toLowerCase().includes('subtotal')) break
        
        const match = line.match(pricePattern)
        if (match) {
            items.push({ name: prev, price: Number(match[1]) })
        }
    }
    return items
}