import { units } from '~/utils/units'

export interface ParseResult {

    verdict: 'parsed' | 'warning' | 'refused'
    unit: string | null
    nameGuess: string | null
    quantity: number | null
    warnings: string[]
    reason?: string
    raw: string

}

const glyphs: Record<string, number> = {
    '¼': 0.25,
    '½': 0.5,
    '¾': 0.75,
    '⅓': 1 / 3,
    '⅔': 2 / 3,
    '⅛': 0.125,
    '⅜': 0.375,
    '⅝': 0.625,
    '⅞': 0.875
}

const unitAbbreviations: Record<string, string> = {

    "c": "cup",
    "c.": "cup",
    "tsp": "teaspoon",
    "tsp.": "teaspoon",
    "t": "teaspoon",
    "t.": "teaspoon",
    "tbsp": "tablespoon",
    "tbsp.": "tablespoon",
    "tbs": "tablespoon",
    "tbs.": "tablespoon",
    "tbl": "tablespoon",
    "tbl.": "tablespoon",
    "tblsp": "tablespoon",
    "tblsp.": "tablespoon",
    "ml": "milliliter",
    "ml.": "milliliter",
    "l": "liter",
    "l.": "liter",
    "gal": "gallon",
    "gal.": "gallon",
    "oz": "ounce",
    "oz.": "ounce",
    "lb": "pound",
    "lb.": "pound",
    "lbs": "pound",
    "lbs.": "pound",
    "g": "gram",
    "g.": "gram",
    "kg": "kilogram",
    "kg.": "kilogram",
    "ea": "each",
    "ea.": "each"
}

const nonMeasurableUnits = [
    'pinch',
    'pinches',
    'dash',
    'dashes',
    'handful',
    'smidgen'
]

// Words that mean "one of these" when the scanner drops the number ("large egg" → 1 large egg)
const sizeWords = ['large', 'medium', 'small']

// Is this word a unit? ("cups", "tsp.", "cup" → yes)
function isUnitWord(word: string): boolean {
    const unit = unitAbbreviations[word] ?? word
    if (units.includes(unit)) return true
    return unit.endsWith('s') && units.includes(unit.slice(0, -1))
}


const glyphPattern = new RegExp(`(\\d+)? ?([${Object.keys(glyphs).join('')}])`, 'g')
const slashFractionPattern = /(\d+)? ?(\d+)\/(\d+)/g

export function parseIngredientLine(line: string): ParseResult {
    line = line.replace(/^[\s•\-:]+/, '')
    const cleanedLine = line.toLowerCase()
        .replace(glyphPattern, (match, whole, glyph) => {
            const base = whole ? Number(whole) : 0
            const value = glyphs[glyph]
            if (value === undefined) return match
            return String(base + value)
        })
        .replace(slashFractionPattern, (match, whole, numerator, denominator) => {
            const base = whole ? Number(whole) : 0
            if (Number(denominator) === 0) { return match }
            const value = Number(numerator) / Number(denominator)
            return String(base + value)
        })


    let words = cleanedLine.split(' ')

    // The scanner sometimes drops a thin "1" ("1 cup sugar" → "cup sugar").
    // If the line starts with a unit or a size word, assume 1 and flag it for her to check.
    let assumedOne = false
    const firstWord = words[0] ?? ''
    if (Number.isNaN(Number(firstWord)) && (isUnitWord(firstWord) || sizeWords.includes(firstWord))) {
        words = ['1', ...words]
        assumedOne = true
    }
    const assumedWarnings = assumedOne ? ['amount was missing, assumed 1'] : []

    const quantity = Number(words[0])
    if (Number.isNaN(quantity)) {
        return {
            verdict: 'refused', unit: null, quantity: null,
            nameGuess: null, warnings: [], reason: 'no quantity found', raw: line
        }
    }

    if (words.length === 2) {
        const name = words[1]
        if (name === undefined) {
            return {
                verdict: 'refused', unit: null, quantity: null, raw: line,
                nameGuess: null, warnings: [], reason: 'no name found'
            }
        }
        return {
            verdict: 'warning', unit: 'each', quantity: quantity,
            nameGuess: name, warnings: [...assumedWarnings, 'no unit specified'], raw: line
        }

    }

    if (words.length < 2) {
        return {
            verdict: 'refused', unit: null, quantity: null,
            nameGuess: null, warnings: [], reason: 'too short to parse. not enough words', raw: line
        }
    }

    const unitWords = words[1]
    if (unitWords === undefined) {
        return {
            verdict: 'refused', unit: null, quantity: null,
            nameGuess: null, warnings: [], reason: 'no unit found', raw: line
        }
    }
    if (unitWords.startsWith('(')) {
        return {
            verdict: 'refused', unit: null, quantity: null,
            nameGuess: null, warnings: [], reason: 'parenthesis found, deferred', raw: line
        }
    }
    if (nonMeasurableUnits.includes(unitWords)) {
        return {
            verdict: 'refused', unit: null, quantity: null,
            nameGuess: null, warnings: [], reason: `non-measurable unit: ${unitWords}`, raw: line
        }
    }

    let unit = unitAbbreviations[unitWords] ?? unitWords
    if (!units.includes(unit)) {
        unit = unit.endsWith('s') ? unit.slice(0, -1) : unit
        if (!units.includes(unit)) {

            return {
                verdict: 'warning', unit: 'each', quantity: quantity,
                nameGuess: words.slice(1).filter(word => word !== 'of').join(' '), warnings: [...assumedWarnings, 'no unit specified'], raw: line
            }
        }
    }

    const nameGuess = words.slice(2).filter(word => word !== 'of').join(' ')

    return {
        verdict: assumedOne ? 'warning' : 'parsed',
        unit: unit,
        quantity: quantity,
        nameGuess: nameGuess,
        warnings: assumedWarnings,
        raw: line

    }

}
