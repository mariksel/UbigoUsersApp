import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';

import { OrdersApi } from '../../application-core/orders/orders-api';
import { OrderStatus } from '../../domain/orders/order-status';
import { ShellSlots } from '../shell/shell-slots';
import { StubOrdersApi } from './orders-api.testing';
import { testSnapshot } from './order-snapshot.testing';
import { OrderStripFeed, orderStripOf } from './order-strip-feed';

const ACTIVE = testSnapshot({ id: 'order-2', statuses: [OrderStatus.Preparing] });
const DELIVERED = testSnapshot({
    statuses: [OrderStatus.Preparing, OrderStatus.OnTheWay, OrderStatus.Delivered],
});

describe("the order strip's content", () => {
    it('is the status of the order in progress, leading to its screen', () => {
        const strip = orderStripOf(ACTIVE, undefined);

        expect(strip).toEqual({ status: 'Preparing', link: '/orders/order-2' });
    });

    it.each([
        ['no order', undefined, undefined],
        ['an order that has ended', DELIVERED, undefined],
        ['the order whose screen is open', ACTIVE, ACTIVE.order.id],
    ])('is nothing for %s', (_name, snapshot, inView) => {
        const strip = orderStripOf(snapshot, inView);

        expect(strip).toBeUndefined();
    });
});

describe('the order strip feed', () => {
    function start(orders: StubOrdersApi | null): { feed: OrderStripFeed; slots: ShellSlots } {
        TestBed.configureTestingModule({
            providers: orders === null ? [] : [{ provide: OrdersApi, useValue: orders }],
        });
        const feed = TestBed.inject(OrderStripFeed);
        const slots = TestBed.inject(ShellSlots);
        feed.start();
        return { feed, slots };
    }

    it('shows the newest order in progress, and follows its changes', async () => {
        const orders = new StubOrdersApi([ACTIVE]);
        const { feed, slots } = start(orders);
        await feed.refresh();
        const shown = slots.orderInProgress();

        orders.emit(ACTIVE);
        feed.start();
        await feed.refresh();

        expect(shown?.status).toBe('Preparing');
        expect(orders.watcherCount).toBe(1);
        expect(orders.listCount).toBeGreaterThan(1);
    });

    it('leaves out the order whose screen is open, and shows it again once it closes', async () => {
        const orders = new StubOrdersApi([ACTIVE]);
        const { feed, slots } = start(orders);
        await feed.refresh();

        feed.showing(ACTIVE.order.id);
        const hidden = slots.orderInProgress();
        feed.showing(undefined);

        expect(hidden).toBeUndefined();
        expect(slots.orderInProgress()?.link).toBe('/orders/order-2');
    });

    it('shows nothing while no Orders backend is bound', async () => {
        const { feed, slots } = start(null);

        await feed.refresh();

        const strip = slots.orderInProgress();
        expect(strip).toBeUndefined();
    });
});
