import { describe, expect, it } from 'vitest';

import { toCount } from '../system/math/math';
import type { AverageScore } from './numbers';
import { toAverageScore, toStars } from './numbers';
import { PublicRating } from './public-rating';
import { RatingTally } from './rating-tally';

const tallyOf = (ratingCount: number, starSum: number): RatingTally =>
    RatingTally.create({ ratingCount: toCount(ratingCount), starSum: toCount(starSum) });

describe('a rating tally', () => {
    it('is made from its count and sum, and cannot change', () => {
        const tally = tallyOf(2, 9);

        const isFrozen = Object.isFrozen(tally);
        expect(tally).toMatchObject({ ratingCount: 2, starSum: 9 });
        expect(isFrozen).toBe(true);
    });

    it.each<[number, number]>([
        [2, 1],
        [2, 11],
        [0, 1],
    ])('refuses %s scores summing to %s stars', (ratingCount, starSum) => {
        const making = (): RatingTally => tallyOf(ratingCount, starSum);

        expect(making).toThrow(RangeError);
    });

    it('starts with no scores', () => {
        const none = RatingTally.none;

        expect(none).toMatchObject({ ratingCount: 0, starSum: 0 });
    });

    it.each<[number, number, number]>([
        [4.7, 320, 1504],
        [4.8, 510, 2448],
        [4.4, 140, 616],
    ])('stands for a seeded %s from %s ratings as %s stars', (average, count, starSum) => {
        const ratingCount = toCount(count);

        const tally = RatingTally.seeded(average, ratingCount);

        expect(tally).toMatchObject({ ratingCount: count, starSum });
    });

    it('adds one food score', () => {
        const tally = tallyOf(2, 9);
        const stars = toStars(3);

        const added = tally.withScore(stars);

        expect(added).toMatchObject({ ratingCount: 3, starSum: 12 });
        expect(tally).toMatchObject({ ratingCount: 2, starSum: 9 });
    });

    it('adds another tally', () => {
        const seeded = tallyOf(320, 1504);
        const added = tallyOf(2, 2);

        const together = seeded.plus(added);

        expect(together).toMatchObject({ ratingCount: 322, starSum: 1506 });
    });
});

describe('a public rating', () => {
    it.each<[number, number, number]>([
        [320, 1504, 4.7],
        [3, 13, 4.3],
        [2, 9, 4.5],
        [1, 5, 5],
        [322, 1506, 4.7],
    ])('of %s ratings summing to %s stars averages %s', (ratingCount, starSum, expected) => {
        const tally = tallyOf(ratingCount, starSum);

        const rating = PublicRating.of(tally);

        expect(rating).toMatchObject({ average: expected, ratingCount });
    });

    it('has no average before any rating', () => {
        const rating = PublicRating.of(RatingTally.none);

        expect(rating).toMatchObject({ average: null, ratingCount: 0 });
    });

    it('is made from its fields, and cannot change', () => {
        const average = toAverageScore(4.7);
        const ratingCount = toCount(320);

        const rating = PublicRating.create({ average, ratingCount });

        const isFrozen = Object.isFrozen(rating);
        expect(rating).toMatchObject({ average: 4.7, ratingCount: 320 });
        expect(isFrozen).toBe(true);
    });

    it.each<[AverageScore | null, number]>([
        [null, 3],
        [toAverageScore(4.7), 0],
    ])('refuses an average of %s from %s ratings', (average, count) => {
        const ratingCount = toCount(count);

        const making = (): PublicRating => PublicRating.create({ average, ratingCount });

        expect(making).toThrow(RangeError);
    });
});
