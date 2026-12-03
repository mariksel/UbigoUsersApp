import { describe, expect, it } from 'vitest';

import { toCount } from '../../../domain/system/math/math';
import { SeededRandomSource } from './seeded-random-source';

const DRAWS = 1000;

/** Draws fractions from a source. */
function draws(source: SeededRandomSource, count: number): readonly number[] {
    return Array.from({ length: count }, () => source.nextFraction());
}

describe('the seeded random source', () => {
    it('gives the same sequence from the same seed', () => {
        const first = new SeededRandomSource(42);
        const second = new SeededRandomSource(42);

        const firstDraws = draws(first, 5);
        const secondDraws = draws(second, 5);

        expect(firstDraws).toEqual(secondDraws);
    });

    it('gives another sequence from another seed', () => {
        const first = new SeededRandomSource(42);
        const second = new SeededRandomSource(43);

        const firstDraws = draws(first, 5);
        const secondDraws = draws(second, 5);

        expect(firstDraws).not.toEqual(secondDraws);
    });

    it('gives fractions from 0 up to 1, spread over the range', () => {
        const seed = Date.UTC(2026, 11, 3);
        const source = new SeededRandomSource(seed);

        const fractions = draws(source, DRAWS);

        const isInRange = fractions.every((fraction) => fraction >= 0 && fraction < 1);
        const low = fractions.filter((fraction) => fraction < 0.5).length;
        expect(isInRange).toBe(true);
        expect(low).toBeGreaterThan(400);
        expect(low).toBeLessThan(600);
    });

    it('makes 6-digit codes', () => {
        const source = new SeededRandomSource(7);
        const length = toCount(6);

        const code = source.digits(length);

        expect(code).toMatch(/^\d{6}$/);
    });

    it('refuses a seed that is not whole', () => {
        const seeding = (): SeededRandomSource => new SeededRandomSource(0.5);

        expect(seeding).toThrow(RangeError);
    });
});
