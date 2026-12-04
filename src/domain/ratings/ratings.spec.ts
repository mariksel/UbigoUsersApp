import { OrderedMap } from 'immutable';
import { describe, expect, it } from 'vitest';

import { toOrderId } from '../system/ids/order-id';
import { toRestaurantId } from '../system/ids/restaurant-id';
import { Instant } from '../system/time/instant';
import { isStarScore, toStarScore } from './numbers';
import { checkComment, COMMENT_MAX_LENGTH, Rating } from './rating';
import { RatingFailure } from './rating-failure';

const KODRA = toRestaurantId('kodra-burger');
const VESA = toRestaurantId('pizzeria-vesa');
const FIVE = toStarScore(5);

const FIELDS = {
    orderId: toOrderId('order-1'),
    foodScores: OrderedMap([[KODRA, FIVE]]),
    deliveryScore: toStarScore(4) as ReturnType<typeof toStarScore> | null,
    comment: 'Hot and quick.' as string | null,
    isCommentPublic: true,
    ratedAt: Instant.ofEpochMilliseconds(1_000),
};

describe('a star score', () => {
    it.each([1, 2, 3, 4, 5])('is made from %s stars', (stars) => {
        const score = toStarScore(stars);

        expect(score).toBe(stars);
    });

    it.each([0, 6, 2.5, -1, Number.NaN])('is refused from %s stars', (stars) => {
        const making = (): number => toStarScore(stars);

        const isScore = isStarScore(stars);
        expect(making).toThrow(RangeError);
        expect(isScore).toBe(false);
    });
});

describe("a rating's comment", () => {
    it.each<[string | null, string | null]>([
        [null, null],
        ['', null],
        ['   ', null],
        ['  Great food ', 'Great food'],
        ['x'.repeat(COMMENT_MAX_LENGTH), 'x'.repeat(COMMENT_MAX_LENGTH)],
    ])('is kept from %j as %j', (text, expected) => {
        const result = checkComment(text);

        expect(result).toEqual({ isOk: true, value: expected });
    });

    it('is refused when it is longer than 500 characters', () => {
        const text = 'x'.repeat(COMMENT_MAX_LENGTH + 1);

        const result = checkComment(text);

        expect(result).toEqual({ isOk: false, code: RatingFailure.CommentTooLong });
    });
});

describe('a rating', () => {
    it('keeps its scores and comment', () => {
        const rating = Rating.create(FIELDS);

        const isFrozen = Object.isFrozen(rating);
        expect(rating).toMatchObject(FIELDS);
        expect(isFrozen).toBe(true);
    });

    it('may have food stars for each restaurant of a combined delivery', () => {
        const foodScores = OrderedMap([
            [KODRA, FIVE],
            [VESA, toStarScore(3)],
        ]);
        const fields = { ...FIELDS, foodScores };

        const rating = Rating.create(fields);

        const restaurants = rating.foodScores.keySeq().toArray();
        expect(restaurants).toEqual([KODRA, VESA]);
    });

    it('may have no delivery stars, as a pickup order has none', () => {
        const fields = { ...FIELDS, deliveryScore: null };

        const rating = Rating.create(fields);

        expect(rating.deliveryScore).toBeNull();
    });

    it('may have no comment', () => {
        const fields = { ...FIELDS, comment: null, isCommentPublic: false };

        const rating = Rating.create(fields);

        expect(rating.comment).toBeNull();
    });

    it.each([
        ['an untrimmed comment', { comment: ' Hot ' }],
        ['an empty comment', { comment: '' }],
        ['a comment too long', { comment: 'x'.repeat(COMMENT_MAX_LENGTH + 1) }],
        ['no food score', { foodScores: OrderedMap() }],
        ['a food score out of range', { foodScores: OrderedMap([[KODRA, 0]]) }],
        ['a delivery score out of range', { deliveryScore: 6 }],
        ['a public comment that is not there', { comment: null }],
    ])('is refused with %s', (_case, change) => {
        const fields = { ...FIELDS, ...change } as typeof FIELDS;

        const making = (): Rating => Rating.create(fields);

        expect(making).toThrow(RangeError);
    });
});
