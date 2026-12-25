import densities from '~/data/densities.json'
import overrides from '~/data/overrides.json'
// Little words that appear in hundreds of names and would match almost everything
const STOP_WORDS = ['and', 'or', 'of', 'the', 'with', 'a', 'in']

type Density = { name: string, density: number }

// "Wheat, flour, white" → ['wheat', 'flour', 'white']
function wordsOf(text: string): string[] {
    return text.toLowerCase().split(/[^a-z]+/).filter(w => w !== '')
}

export function searchDensities(query: string): Density[] {
    const searchWords = wordsOf(query).filter(w => !STOP_WORDS.includes(w))
    
    if (searchWords.length === 0) return []

    // Entries that share at least one word with her search
    const hits = densities.filter(d =>
        wordsOf(d.name).some(w => searchWords.some(s => w.startsWith(s)))
    )
    // The override for exactly what she typed, if there is one
    const overrideName = (overrides as Record<string, string>)[query.toLowerCase().trim()]
    if (!overrideName) return hits

    const top = densities.filter(d => d.name === overrideName)
    const rest = hits.filter(d => d.name !== overrideName)
    return [...top, ...rest]
}