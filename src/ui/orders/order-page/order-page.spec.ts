import { Component, input } from '@angular/core';
import type { Type } from '@angular/core';
import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it } from 'vitest';

import { AccountFailure } from '../../../application-core/account/account-failure';
import type { IOrderSnapshot } from '../../../application-core/orders/order-snapshot';
import { OrdersApi } from '../../../application-core/orders/orders-api';
import { DeclineReason } from '../../../domain/orders/decline-reason';
import { OrderStatus } from '../../../domain/orders/order-status';
import type { OrderId } from '../../../domain/system/ids/order-id';
import { NetworkFailure } from '../../../domain/system/results/network-failure';
import { ShellSlots } from '../../shell/shell-slots';
import { StubOrdersApi } from '../orders-api.testing';
import { testSnapshot } from '../order-snapshot.testing';
import { OrderPage } from './order-page';
import { OrderPart, OrderParts } from './order-parts';

/** Stands in for Tracking's panel. */
@Component({ selector: 'app-stub-tracking', template: '{{ snapshot().order.number }}' })
class StubTracking {
    readonly snapshot = input.required<IOrderSnapshot>();
}

/** Stands in for Ratings' form. */
@Component({ selector: 'app-stub-rating', template: '{{ orderId() }}' })
class StubRating {
    readonly orderId = input.required<OrderId>();
}

/** The stub parts, as the route binds the real ones. */
class StubParts extends OrderParts {
    load(part: OrderPart): Promise<Type<unknown>> {
        return Promise.resolve(part === OrderPart.Tracking ? StubTracking : StubRating);
    }
}

const ACTIVE = testSnapshot({ id: 'order-2', statuses: [OrderStatus.OnTheWay] });
const DELIVERED_ACTIVE = testSnapshot({
    id: 'order-2',
    statuses: [OrderStatus.Preparing, OrderStatus.OnTheWay, OrderStatus.Delivered],
});
const DECLINED = testSnapshot({
    id: 'order-3',
    statuses: [OrderStatus.Declined],
    declineReason: DeclineReason.ItemUnavailable,
});

interface IRendered {
    readonly fixture: ComponentFixture<OrderPage>;
    readonly element: HTMLElement;
}

async function render(orders: StubOrdersApi, orderId: string): Promise<IRendered> {
    TestBed.configureTestingModule({
        providers: [
            provideRouter([]),
            { provide: OrdersApi, useValue: orders },
            { provide: OrderParts, useValue: new StubParts() },
        ],
    });
    const fixture = TestBed.createComponent(OrderPage);
    fixture.componentRef.setInput('orderId', orderId);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    return { fixture, element };
}

describe('the order page', () => {
    it('shows the tracking of an order in progress, and hides its strip', async () => {
        const orders = new StubOrdersApi([ACTIVE]);

        const { element } = await render(orders, 'order-2');

        const slots = TestBed.inject(ShellSlots);
        expect(element.querySelector('app-stub-tracking')?.textContent).toBe('4821');
        const receipt = element.querySelector('app-receipt');
        expect(receipt).toBeNull();
        const strip = slots.orderInProgress();
        expect(strip).toBeUndefined();
    });

    it('moves to the receipt and the rating once the order is delivered', async () => {
        const orders = new StubOrdersApi([ACTIVE]);
        const { fixture, element } = await render(orders, 'order-2');

        orders.emit(DELIVERED_ACTIVE);
        await fixture.whenStable();

        const reorder = element.querySelector<HTMLButtonElement>('.side button');
        const tracking = element.querySelector('app-stub-tracking');
        expect(tracking).toBeNull();
        expect(element.querySelector('h1')?.textContent).toBe('Order UB-4821');
        const receipt = element.querySelector('app-receipt');
        expect(receipt).not.toBeNull();
        expect(element.querySelector('app-stub-rating')?.textContent).toBe('order-2');
        expect(reorder?.disabled).toBe(true);
    });

    it('ignores the changes of other orders', async () => {
        const orders = new StubOrdersApi([ACTIVE, DECLINED]);
        const { fixture, element } = await render(orders, 'order-2');

        orders.emit(DECLINED);
        await fixture.whenStable();

        const tracking = element.querySelector('app-stub-tracking');
        expect(tracking).not.toBeNull();
    });

    it("gives a declined order's reason, with no rating", async () => {
        const orders = new StubOrdersApi([DECLINED]);

        const { element } = await render(orders, 'order-3');

        expect(element.querySelector('.outcome')?.textContent).toContain(
            'An item you ordered is no longer available.',
        );
        const rating = element.querySelector('app-stub-rating');
        expect(rating).toBeNull();
    });

    it('asks a signed-out customer to sign in', async () => {
        const orders = new StubOrdersApi([ACTIVE]);
        orders.failure = AccountFailure.SessionEnded;

        const { element } = await render(orders, 'order-2');

        expect(element.querySelector('.note')?.textContent).toBe('Sign in to see this order');
        const signInLink = element.querySelector('a[appButton]')?.getAttribute('href');
        expect(signInLink).toBe('/sign-in');
    });

    it('says when the order cannot be found', async () => {
        const orders = new StubOrdersApi();

        const { element } = await render(orders, 'order-9');

        expect(element.querySelector('.note')?.textContent).toBe('This order could not be found.');
    });

    it('offers to try again when the order cannot be read', async () => {
        const orders = new StubOrdersApi([ACTIVE]);
        orders.failure = NetworkFailure.Unavailable;
        const { fixture, element } = await render(orders, 'order-2');
        orders.failure = undefined;

        element.querySelector<HTMLButtonElement>('button')?.click();
        await fixture.whenStable();

        const tracking = element.querySelector('app-stub-tracking');
        expect(tracking).not.toBeNull();
    });

    it("stops its watch of the orders when it goes, leaving only the strip's", async () => {
        const orders = new StubOrdersApi([ACTIVE]);
        const { fixture } = await render(orders, 'order-2');

        fixture.destroy();

        expect(orders.watcherCount).toBe(1);
    });

    it('says the order cannot be found when the route gives no ID', async () => {
        const orders = new StubOrdersApi([ACTIVE]);

        const { element } = await render(orders, '');

        const note = element.querySelector('.note')?.textContent;
        const title = element.querySelector('h1')?.textContent;
        expect(note).toBe('This order could not be found.');
        expect(title).toBe('Order');
    });
});
