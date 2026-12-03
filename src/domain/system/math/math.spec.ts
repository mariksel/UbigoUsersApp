import { describe, expect, it } from 'vitest';

import { isWhole, toCount, toFraction } from './math';

describe('isWhole', () => {
    it.each<[number, number, boolean]>([
        [0, 0, true],
        [5, 1, true],
        [0, 1, false],
        [-1, 0, false],
        [1.5, 0, false],
        [Number.NaN, 0, false],
        [Number.MAX_SAFE_INTEGER + 1, 0, false],
    ])('says whether %s is whole from %s: %s', (value, from, isExpected) => {
        const isWholeFrom = isWhole(value, from);

        expect(isWholeFrom).toBe(isExpected);
    });
});

describe('a count', () => {
    it.each([0, 1, 42])('is made from %s', (value) => {
        const count = toCount(value);

        expect(count).toBe(value);
    });

    it.each([-1, 0.5, Number.NaN, Number.POSITIVE_INFINITY])('refuses %s', (value) => {
        const making = (): number => toCount(value);

        expect(making).toThrow(RangeError);
    });
});

describe('a fraction', () => {
    it.each([0, 0.5, 0.999_999])('is made from %s', (value) => {
        const fraction = toFraction(value);

        expect(fraction).toBe(value);
    });

    it.each([-0.1, 1, 1.5, Number.NaN])('refuses %s', (value) => {
        const making = (): number => toFraction(value);

        expect(making).toThrow(RangeError);
    });
});
