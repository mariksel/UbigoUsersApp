import { describe, expect, it } from 'vitest';

import { endSentence } from './sentences';

describe('endSentence', () => {
    it.each([
        ['Enjoy your meal from Pizzeria Vesa', 'Enjoy your meal from Pizzeria Vesa.'],
        ['Enjoy your meal from Kodra Burger Co.', 'Enjoy your meal from Kodra Burger Co.'],
    ])('ends "%s" as "%s"', (text, expected) => {
        const ended = endSentence(text);

        expect(ended).toBe(expected);
    });
});
