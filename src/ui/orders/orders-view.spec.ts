import { describe, expect, it } from 'vitest';

import { OrderStatus } from '../../domain/orders/order-status';
import { BadgeTone } from '../system/components/badge/badge';
import { testSnapshot } from './order-snapshot.testing';
import { orderRowView, ordersListView } from './orders-view';

const ACTIVE = testSnapshot({ id: 'order-2', number: 4822, statuses: [OrderStatus.Preparing] });
const DELIVERED = testSnapshot({
    id: 'order-1',
    number: 4821,
    statuses: [OrderStatus.Preparing, OrderStatus.OnTheWay, OrderStatus.Delivered],
});

describe('the orders list', () => {
    it('puts the orders in progress first, then the past ones', () => {
        const view = ordersListView([ACTIVE, DELIVERED], 2);

        const inProgress = view.inProgress.map((row) => row.id);
        const past = view.past.map((row) => row.id);
        expect(inProgress).toEqual([ACTIVE.order.id]);
        expect(past).toEqual([DELIVERED.order.id]);
        expect(view.isEmpty).toBe(false);
    });

    it('says there are more orders while fewer are loaded than there are', () => {
        const view = ordersListView([ACTIVE], 2);

        expect(view.hasMore).toBe(true);
    });

    it('is empty with no orders', () => {
        const view = ordersListView([], 0);

        expect(view.isEmpty).toBe(true);
        expect(view.hasMore).toBe(false);
    });
});

describe('an order in the list', () => {
    it('shows its restaurant, status, date, number and total, and opens its screen', () => {
        const row = orderRowView(DELIVERED);

        expect(row).toMatchObject({
            link: '/orders/order-1',
            restaurant: 'Pizzeria Vesa',
            status: 'Delivered',
            tone: BadgeTone.Neutral,
            placed: '3 Dec, 19:12 · UB-4821',
            label: 'Pizzeria Vesa, order UB-4821, Delivered',
        });
        expect(row.summary).toMatch(/^3 items · /);
    });
});
