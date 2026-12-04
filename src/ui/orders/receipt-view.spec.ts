import { describe, expect, it } from 'vitest';

import { CancelledBy } from '../../domain/orders/cancelled-by';
import { DeclineReason } from '../../domain/orders/decline-reason';
import { OrderStatus } from '../../domain/orders/order-status';
import { toMoney } from '../../domain/system/money/numbers';
import { testSnapshot } from './order-snapshot.testing';
import { receiptView } from './receipt-view';

const DELIVERED_STATUSES = [OrderStatus.Preparing, OrderStatus.OnTheWay, OrderStatus.Delivered];

describe('the receipt', () => {
    it('lists the items with their options and prices', () => {
        const snapshot = testSnapshot({ statuses: DELIVERED_STATUSES });

        const view = receiptView(snapshot);

        const lines = view.lines.map((line) => [line.quantity, line.name, line.options]);
        expect(lines).toEqual([
            ['2×', 'pepperoni-pizza', 'size-medium, extra-olives'],
            ['1×', 'caesar-salad', ''],
        ]);
        expect(view.title).toBe('Order UB-4821');
        expect(view.address).toBe('Rruga Myslym Shyri 24');
    });

    it('says a delivered order was paid in cash, with the change', () => {
        const snapshot = testSnapshot({ statuses: DELIVERED_STATUSES, payWith: toMoney(5000) });

        const view = receiptView(snapshot);

        expect(view.isDelivered).toBe(true);
        expect(view.payment).toBe('Paid in cash on delivery');
        expect(view.change).toMatch(/^Paid with 5,000 ALL, change [\d,]+ ALL$/);
        expect(view.outcome).toBeNull();
    });

    it('lists each status change with its time, placing first', () => {
        const snapshot = testSnapshot({ statuses: DELIVERED_STATUSES });

        const view = receiptView(snapshot);

        expect(view.times).toEqual([
            { label: 'Order placed', time: '19:12' },
            { label: 'Preparing', time: '19:14' },
            { label: 'On the way', time: '19:38' },
            { label: 'Delivered', time: '19:52' },
        ]);
    });

    it("gives a declined order's reason, and says nothing was paid", () => {
        const snapshot = testSnapshot({
            statuses: [OrderStatus.Declined],
            declineReason: DeclineReason.KitchenBusy,
        });

        const view = receiptView(snapshot);

        expect(view.outcome).toEqual({
            title: 'The restaurant declined this order',
            text: 'The kitchen is too busy right now.',
        });
        expect(view.payment).toBe('Nothing was paid: the order was not delivered.');
        expect(view.change).toBe('');
    });

    it.each([
        [CancelledBy.Customer, 'Cancelled by you'],
        [CancelledBy.Support, 'Cancelled by support'],
        [CancelledBy.SoldOut, 'Cancelled, sold out'],
    ])('says who cancelled an order: %s', (cancelledBy, text) => {
        const snapshot = testSnapshot({ statuses: [OrderStatus.Cancelled], cancelledBy });

        const view = receiptView(snapshot);

        expect(view.outcome).toEqual({ title: 'This order was cancelled', text });
    });
});
