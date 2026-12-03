import { describe, expect, it } from 'vitest';

import { formatLek, formatScore } from './format';

describe('formatLek', () => {
    it.each([
        [0, '0 ALL'],
        [150, '150 ALL'],
        [1200, '1,200 ALL'],
        [3400, '3,400 ALL'],
        [1250000, '1,250,000 ALL'],
    ])('writes %d lek as %s', (amount, expected) => {
        const text = formatLek(amount);

        expect(text).toBe(expected);
    });
});

describe('formatScore', () => {
    it.each([
        [4.7, '4.7'],
        [5, '5.0'],
        [4.25, '4.3'],
    ])('writes %d as %s', (score, expected) => {
        const text = formatScore(score);

        expect(text).toBe(expected);
    });
});
