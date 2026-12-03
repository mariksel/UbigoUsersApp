import { describe, expect, it } from 'vitest';

import { isWellFormedId } from '../../../domain/system/ids/branded-id';
import { toCount } from '../../../domain/system/math/math';
import { FixedRandomSource } from './fixed-random-source.testing';

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe('a fixed random source', () => {
    it('gives its fractions in turn, starting again when it runs out', () => {
        const random = new FixedRandomSource([0.1, 0.5]);

        const drawn = [random.nextFraction(), random.nextFraction(), random.nextFraction()];

        expect(drawn).toEqual([0.1, 0.5, 0.1]);
        expect(random.drawnCount).toBe(3);
    });

    it.each<[readonly number[]]>([[[]], [[1]], [[-0.1]]])(
        'refuses the fractions %j',
        (fractions) => {
            const making = (): FixedRandomSource => new FixedRandomSource(fractions);

            expect(making).toThrow(RangeError);
        },
    );
});

describe('a random source', () => {
    it.each<[number, number, number]>([
        [0, 6, 0],
        [0.5, 6, 3],
        [0.999, 6, 5],
        [0.999, 1, 0],
    ])('turns %s into a whole number below %s: %s', (fraction, limit, expected) => {
        const random = new FixedRandomSource([fraction]);
        const below = toCount(limit);

        const whole = random.wholeBelow(below);

        expect(whole).toBe(expected);
    });

    it('refuses a limit of 0', () => {
        const random = new FixedRandomSource([0.5]);
        const limit = toCount(0);

        const drawing = (): number => random.wholeBelow(limit);

        expect(drawing).toThrow(RangeError);
    });

    it('makes a code of random digits, such as an SMS code', () => {
        const random = new FixedRandomSource([0.1, 0.25, 0.99, 0, 0.5, 0.75]);
        const length = toCount(6);

        const code = random.digits(length);

        expect(code).toBe('129057');
    });

    it.each<[readonly number[], string]>([
        [[0], '00000000-0000-4000-8000-000000000000'],
        [[0.999], 'ffffffff-ffff-4fff-bfff-ffffffffffff'],
    ])('makes a new ID from %j as a version 4 UUID: %s', (fractions, expected) => {
        const random = new FixedRandomSource(fractions);

        const id = random.newId('OrderId');

        expect(id).toBe(expected);
    });

    it('makes well-formed version 4 UUIDs from any fractions', () => {
        const random = new FixedRandomSource([0.13, 0.42, 0.77, 0.05, 0.91, 0.38, 0.64]);

        const id = random.newId('OrderId');

        const isWellFormed = isWellFormedId(id);
        expect(id).toMatch(UUID_V4);
        expect(isWellFormed).toBe(true);
    });
});
