import { describe, it, expect } from 'vitest';
import { priceRecipe } from './pricing';
import type { Ingredient } from '~/stores/pantry';

describe('priceRecipe', () => {
    it('should calculate batch and serving price correctly', () => {
        const recipe = {
            id: 1, name: 'test recipe', hoursPerBatch: 1, servingsPerBatch: 10, profitMargin: 0.10, batchesPerMonth: 100,
            ingredients: [{ ingredientId: 1, quantity: 1, unit: 'cup', estimate: null, lineIndex: null }]
        };
        const pantry = [
            { id: 1, name: 'Wheat, flour, white', quantity: 1, unit: 'cup', cost: 1, densityName: null, label: '' }
        ];
        const result = priceRecipe(recipe, pantry, 10, 100, 100);
        expect(result.ok).toBe(true);
        if (result.ok) {
            expect(result.batchPrice).toBeCloseTo(13.33, 2);
            expect(result.servingPrice).toBeCloseTo(1.33, 2);
            expect(result.unpriced).toEqual([]);
        }
    });

    it('should return error when hourlyWage is null', () => {
        const recipe = {
            id: 1, name: 'test recipe', hoursPerBatch: 1, servingsPerBatch: 10, profitMargin: 0.10, batchesPerMonth: 100,
            ingredients: [{ ingredientId: 1, quantity: 1, unit: 'cup', estimate: null, lineIndex: null }]
        };
        const pantry = [{ id: 1, name: 'Wheat, flour, white', quantity: 1, unit: 'cup', cost: 1, densityName: null, label: '' }];
        const result = priceRecipe(recipe, pantry, null, 100, 100);
        expect(result.ok).toBe(false);
        if (!result.ok) expect(result.error).toBe('Hourly wage is required for pricing');
    });

    it('should return error when monthlyOverhead is null', () => {
        const recipe = {
            id: 1, name: 'test recipe', hoursPerBatch: 1, servingsPerBatch: 10, profitMargin: 0.10, batchesPerMonth: 100,
            ingredients: [{ ingredientId: 1, quantity: 1, unit: 'cup', estimate: null, lineIndex: null }]
        };
        const pantry = [{ id: 1, name: 'Wheat, flour, white', quantity: 1, unit: 'cup', cost: 1, densityName: null, label: '' }];
        const result = priceRecipe(recipe, pantry, 10, null, 100);
        expect(result.ok).toBe(false);
        if (!result.ok) expect(result.error).toBe('Monthly overhead is required for pricing');
    });

    it('should return error when monthlyHoursWorked is null', () => {
        const recipe = {
            id: 1, name: 'test recipe', hoursPerBatch: 1, servingsPerBatch: 10, profitMargin: 0.10, batchesPerMonth: 100,
            ingredients: [{ ingredientId: 1, quantity: 1, unit: 'cup', estimate: null, lineIndex: null }]
        };
        const pantry = [{ id: 1, name: 'Wheat, flour, white', quantity: 1, unit: 'cup', cost: 1, densityName: null, label: '' }];
        const result = priceRecipe(recipe, pantry, 10, 100, null);
        expect(result.ok).toBe(false);
        if (!result.ok) expect(result.error).toBe('Monthly hours worked is required for pricing');
    });

    it('should return error when monthlyHoursWorked is zero', () => {
        const recipe = {
            id: 1, name: 'test recipe', hoursPerBatch: 1, servingsPerBatch: 10, profitMargin: 0.10, batchesPerMonth: 100,
            ingredients: [{ ingredientId: 1, quantity: 1, unit: 'cup', estimate: null, lineIndex: null }]
        };
        const pantry = [{ id: 1, name: 'Wheat, flour, white', quantity: 1, unit: 'cup', cost: 1, densityName: null, label: '' }];
        const result = priceRecipe(recipe, pantry, 10, 100, 0);
        expect(result.ok).toBe(false);
        if (!result.ok) expect(result.error).toBe('Monthly hours worked cannot be zero');
    });

    // CHANGED: a missing pantry item no longer blocks the price; it is skipped and counted
    it('skips an ingredient that is missing from the pantry, and counts it', () => {
        const recipe = {
            id: 1, name: 'test recipe', hoursPerBatch: 1, servingsPerBatch: 10, profitMargin: 0.10, batchesPerMonth: 100,
            ingredients: [{ ingredientId: 1, quantity: 1, unit: 'cup', estimate: null, lineIndex: 0 }]
        };
        const pantry: Ingredient[] = [];
        const result = priceRecipe(recipe, pantry, 10, 100, 100);
        expect(result.ok).toBe(true);
        if (result.ok) {
            expect(result.unpriced.length).toBe(1);
            expect(result.unpriced[0]?.lineIndex).toBe(0);
            expect(result.batchPrice).toBeCloseTo(12.22, 2); // labor 10 + overhead 1, no ingredients, / 0.9
        }
    });

    // CHANGED: units that can't convert no longer block the price; skipped and counted with a plain reason
    it('skips an ingredient whose units cannot convert, with a plain-language reason', () => {
        const recipe = {
            id: 1, name: 'test recipe', hoursPerBatch: 1, servingsPerBatch: 10, profitMargin: 0.10, batchesPerMonth: 100,
            ingredients: [{ ingredientId: 1, quantity: 1, unit: 'each', estimate: null, lineIndex: 2 }]
        };
        const pantry = [{ id: 1, name: 'Wheat, flour, white', quantity: 1, unit: 'cup', cost: 1, densityName: null, label: '' }];
        const result = priceRecipe(recipe, pantry, 10, 100, 100);
        expect(result.ok).toBe(true);
        if (result.ok) {
            expect(result.unpriced).toEqual([
                { lineIndex: 2, name: 'Wheat, flour, white', reason: 'is bought in cups but the recipe uses pieces' }
            ]);
        }
    });

    // NEW: one bad line doesn't stop the good lines from being priced
    it('prices the good lines even when another line cannot be priced', () => {
        const recipe = {
            id: 1, name: 'test recipe', hoursPerBatch: 1, servingsPerBatch: 10, profitMargin: 0.10, batchesPerMonth: 100,
            ingredients: [
                { ingredientId: 1, quantity: 1, unit: 'cup', estimate: null, lineIndex: 0 },       // flour: $1
                { ingredientId: 2, quantity: 1, unit: 'teaspoon', estimate: null, lineIndex: 1 }   // cayenne: can't convert
            ]
        };
        const pantry = [
            { id: 1, name: 'flour', quantity: 1, unit: 'cup', cost: 1, densityName: null, label: '' },
            { id: 2, name: 'cayenne', quantity: 2, unit: 'ounce', cost: 5, densityName: null, label: '' }
        ];
        const result = priceRecipe(recipe, pantry, 10, 100, 100);
        expect(result.ok).toBe(true);
        if (result.ok) {
            expect(result.batchPrice).toBeCloseTo(13.33, 2);   // same as flour alone
            expect(result.unpriced.map(u => u.name)).toEqual(['cayenne']);
        }
    });

    it('uses the density she picked, not the name she typed', () => {
        const recipe = {
            id: 1, name: 'test recipe', hoursPerBatch: 1, servingsPerBatch: 10, profitMargin: 0.10, batchesPerMonth: 100,
            ingredients: [{ ingredientId: 1, quantity: 1, unit: 'cup', estimate: null, lineIndex: null }]
        }
        const pantry = [{ id: 1, name: 'floir', quantity: 1, unit: 'pound', cost: 1, densityName: 'Wheat, flour, white', label: '' }]
        const result = priceRecipe(recipe, pantry, 10, 100, 100)
        expect(result.ok && result.unpriced.length === 0).toBe(true)
    });

    it('ignores the typed name when she picked nothing', () => {
        const recipe = {
            id: 1, name: 'test recipe', hoursPerBatch: 1, servingsPerBatch: 10, profitMargin: 0.10, batchesPerMonth: 100,
            ingredients: [{ ingredientId: 1, quantity: 1, unit: 'cup', estimate: null, lineIndex: null }]
        }
        const pantry = [{ id: 1, name: 'Wheat, flour, white', quantity: 1, unit: 'pound', cost: 1, densityName: null, label: '' }]
        const result = priceRecipe(recipe, pantry, 10, 100, 100)
        expect(result.ok && result.unpriced.length === 1).toBe(true)
    });

    it('uses her estimate when the units cannot convert', () => {
        const recipe = {
            id: 1, name: 'test recipe', hoursPerBatch: 1, servingsPerBatch: 10, profitMargin: 0.10, batchesPerMonth: 100,
            ingredients: [{ ingredientId: 1, quantity: 2, unit: 'tablespoon', estimate: 0.50, lineIndex: null }]
        }
        const pantry = [{ id: 1, name: 'cumin', quantity: 4, unit: 'ounce', cost: 5, densityName: null, label: '' }]
        const result = priceRecipe(recipe, pantry, 10, 100, 100)
        expect(result.ok).toBe(true)
        if (result.ok) expect(result.batchPrice).toBeCloseTo(12.78, 2)
    });

    it('uses the real conversion even when an old estimate exists', () => {
        const recipe = {
            id: 1, name: 'test recipe', hoursPerBatch: 1, servingsPerBatch: 10, profitMargin: 0.10, batchesPerMonth: 100,
            ingredients: [{ ingredientId: 1, quantity: 1, unit: 'cup', estimate: 5, lineIndex: null }]
        }
        const pantry = [{ id: 1, name: 'Wheat, flour, white', quantity: 1, unit: 'cup', cost: 1, densityName: 'Wheat, flour, white', label: '' }]
        const result = priceRecipe(recipe, pantry, 10, 100, 100)
        expect(result.ok).toBe(true)
        if (result.ok) expect(result.batchPrice).toBeCloseTo(13.33, 2)
    });
})