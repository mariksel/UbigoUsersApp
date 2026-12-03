import { describe, expect, it } from 'vitest';

import { isWellFormedId, toBrandedId } from './branded-id';
import type { OrderId } from './order-id';
import { toOrderId } from './order-id';
import type { RestaurantId } from './restaurant-id';
import { toRestaurantId } from './restaurant-id';

describe('a branded ID', () => {
    it.each([
        'a',
        'kodra-burger',
        'order_1.2',
        '0d6e1c52-8f3b-4c1e-9a77-2b5f0e4d9c11',
        'x'.repeat(64),
    ])('is made from %s', (value) => {
        const id = toBrandedId('TestId', value);

        expect(id).toBe(value);
    });

    it.each(['', ' a', 'a b', '-a', 'a/b', 'ë', 'x'.repeat(65)])('refuses "%s"', (value) => {
        const making = (): string => toBrandedId('TestId', value);

        expect(making).toThrow(RangeError);
    });

    it('names its kind when it refuses text', () => {
        const making = (): string => toOrderId('');

        expect(making).toThrow(/^OrderId must be/);
    });

    it.each<[string, boolean]>([
        ['order-1', true],
        ['order 1', false],
    ])('says whether %s is well formed: %s', (value, isExpected) => {
        const isWellFormed = isWellFormedId(value);

        expect(isWellFormed).toBe(isExpected);
    });
});

describe('IDs of different kinds', () => {
    it('cannot be mixed, nor made from plain text, without a conversion', () => {
        const orderId = toOrderId('same');
        const restaurantId = toRestaurantId('same');

        // @ts-expect-error A restaurant's ID is not an order's.
        const mixed: OrderId = restaurantId;
        // @ts-expect-error Plain text is not a restaurant's ID.
        const plain: RestaurantId = 'same';

        expect(orderId).toBe(restaurantId);
        expect([mixed, plain]).toEqual(['same', 'same']);
    });
});
