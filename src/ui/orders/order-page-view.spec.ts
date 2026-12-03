import { describe, expect, it } from 'vitest';

import { OrderStatus } from '../../domain/orders/order-status';
import { OrderPart } from './order-page/order-parts';
import { orderPageView } from './order-page-view';
import { testSnapshot } from './order-snapshot.testing';

describe("an order's screen", () => {
    it('tracks an order in progress', () => {
        const snapshot = testSnapshot({ statuses: [OrderStatus.Preparing] });

        const view = orderPageView(snapshot);

        expect(view.isTracking).toBe(true);
        expect(view.part).toBe(OrderPart.Tracking);
        expect(view.partInputs).toEqual({ snapshot });
        expect(view.receipt).toBeNull();
    });

    it('shows the receipt and the rating of a delivered order', () => {
        const snapshot = testSnapshot({
            statuses: [OrderStatus.Preparing, OrderStatus.OnTheWay, OrderStatus.Delivered],
        });

        const view = orderPageView(snapshot);

        expect(view.isTracking).toBe(false);
        expect(view.part).toBe(OrderPart.Rating);
        expect(view.partInputs).toEqual({ orderId: snapshot.order.id });
        expect(view.receipt?.isDelivered).toBe(true);
    });

    it('shows only the receipt of a declined order', () => {
        const snapshot = testSnapshot({ statuses: [OrderStatus.Declined] });

        const view = orderPageView(snapshot);

        expect(view.part).toBeUndefined();
        expect(view.receipt?.status).toBe('Declined');
    });
});
