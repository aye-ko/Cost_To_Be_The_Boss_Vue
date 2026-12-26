// Turns what she types in the Amount box into a number.
// "2" → 2, "1.5" → 1.5, "1/2" → 0.5, "1 1/2" → 1.5, "½" → 0.5, "1½" → 1.5
// Anything else (empty, words, divide by zero) → null, so the guard rail can say "Enter an amount."

const glyphs: Record<string, number> = {
    '¼': 0.25, '½': 0.5, '¾': 0.75, '⅓': 1 / 3, '⅔': 2 / 3,
    '⅛': 0.125, '⅜': 0.375, '⅝': 0.625, '⅞': 0.875
}

export function parseAmount(text: string): number | null {
    const t = text.trim()
    if (t === '') return null

    // Plain number: "2", "1.5", ".5"
    if (/^\d*\.?\d+$/.test(t)) return Number(t)

    // Glyph, with or without a whole number: "½", "1½", "1 ½"
    const glyph = t.match(/^(\d+)?\s*([¼½¾⅓⅔⅛⅜⅝⅞])$/)
    if (glyph) {
        const whole = glyph[1] ? Number(glyph[1]) : 0
        const part = glyphs[glyph[2] ?? '']
        return part === undefined ? null : whole + part
    }

    // Slash fraction, with or without a whole number: "1/2", "1 1/2"
    const slash = t.match(/^(?:(\d+)\s+)?(\d+)\/(\d+)$/)
    if (slash) {
        const whole = slash[1] ? Number(slash[1]) : 0
        const bottom = Number(slash[3])
        if (bottom === 0) return null
        return whole + Number(slash[2]) / bottom
    }

    return null
}