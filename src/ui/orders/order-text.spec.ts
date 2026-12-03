import { describe, expect, it } from 'vitest';

import { CancelledBy } from '../../domain/orders/cancelled-by';
import { DeclineReason } from '../../domain/orders/decline-reason';
import { ORDER_STATUSES } from '../../domain/orders/order-status';
import { TEXT } from '../system/text/text';

describe("the text catalogue's order words", () => {
    it('label every order status, by its code', () => {
        const keys = Object.keys(TEXT.orders.status);

        expect(keys).toEqual(ORDER_STATUSES);
    });

    it('word every decline reason, by its code', () => {
        const keys = Object.keys(TEXT.orders.declineReason);

        const codes = Object.values(DeclineReason);
        expect(keys).toEqual(codes);
    });

    it('say who cancelled, by the code, support as "Cancelled by support"', () => {
        const keys = Object.keys(TEXT.orders.cancelledBy);

        const codes = Object.values(CancelledBy);
        expect(keys).toEqual(codes);
        expect(TEXT.orders.cancelledBy[CancelledBy.Support]).toBe('Cancelled by support');
    });
});
