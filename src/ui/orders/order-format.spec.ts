import { describe, expect, it } from 'vitest';

import { OrderStatus } from '../../domain/orders/order-status';
import { BadgeTone } from '../system/components/badge/badge';
import {
    dateText,
    itemCountText,
    orderNumberText,
    orderSummaryText,
    statusTone,
} from './order-format';
import { PLACED_AT, testOrder } from './order-snapshot.testing';

describe("an order's words", () => {
    it('write its number as UB- and the number', () => {
        const order = testOrder({ number: 4821 });

        const text = orderNumberText(order);

        expect(text).toBe('UB-4821');
    });

    it('count each one of a line as an item', () => {
        const order = testOrder();

        const text = itemCountText(order);

        expect(text).toBe('3 items');
    });

    it('sum up its items and total', () => {
        const order = testOrder();

        const text = orderSummaryText(order);

        expect(text).toMatch(/^3 items · [\d,]+ ALL$/);
    });

    it('write a moment as its day and time in Tirana', () => {
        const text = dateText(PLACED_AT);

        expect(text).toBe('3 Dec, 19:12');
    });

    it.each([
        [OrderStatus.AwaitingAcceptance, BadgeTone.Soft],
        [OrderStatus.Preparing, BadgeTone.Soft],
        [OrderStatus.OnTheWay, BadgeTone.Soft],
        [OrderStatus.Delivered, BadgeTone.Neutral],
        [OrderStatus.ReadyForPickup, BadgeTone.Soft],
        [OrderStatus.Collected, BadgeTone.Neutral],
        [OrderStatus.Declined, BadgeTone.Error],
        [OrderStatus.Cancelled, BadgeTone.Error],
    ])('colour a %s badge %s', (status, tone) => {
        const shown = statusTone(status);

        expect(shown).toBe(tone);
    });
});
