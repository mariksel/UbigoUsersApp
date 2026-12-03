import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it } from 'vitest';

import type { IOrderSnapshot } from '../../../application-core/orders/order-snapshot';
import { AccountFailure } from '../../../application-core/account/account-failure';
import { OrdersApi } from '../../../application-core/orders/orders-api';
import { OrderStatus } from '../../../domain/orders/order-status';
import { NetworkFailure } from '../../../domain/system/results/network-failure';
import { StubOrdersApi } from '../orders-api.testing';
import { testSnapshot } from '../order-snapshot.testing';
import { OrdersPage } from './orders-page';

const DELIVERED = testSnapshot({
    id: 'order-1',
    number: 4821,
    statuses: [OrderStatus.Preparing, OrderStatus.OnTheWay, OrderStatus.Delivered],
});
const ACTIVE = testSnapshot({ id: 'order-2', number: 4822, statuses: [OrderStatus.Preparing] });

interface IRendered {
    readonly fixture: ComponentFixture<OrdersPage>;
    readonly element: HTMLElement;
    readonly orders: StubOrdersApi;
}

async function render(orders: StubOrdersApi): Promise<IRendered> {
    TestBed.configureTestingModule({
        providers: [provideRouter([]), { provide: OrdersApi, useValue: orders }],
    });
    const fixture = TestBed.createComponent(OrdersPage);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    return { fixture, element, orders };
}

const titlesOf = (element: HTMLElement): (string | undefined)[] =>
    [...element.querySelectorAll('.group-title')].map((title) => title.textContent);

/** Past orders enough to need a second page of 20. */
function manyPastOrders(count: number): readonly IOrderSnapshot[] {
    return Array.from({ length: count }, (_, index) =>
        testSnapshot({
            id: `order-${index + 1}`,
            number: index + 1,
            statuses: [OrderStatus.Declined],
        }),
    );
}

describe('the orders page', () => {
    it('lists the orders in progress first, then the past ones, each opening its screen', async () => {
        const orders = new StubOrdersApi([DELIVERED, ACTIVE]);

        const { element } = await render(orders);

        const links = [...element.querySelectorAll('a.row')].map((row) =>
            row.getAttribute('href'),
        );
        const titles = titlesOf(element);
        expect(titles).toEqual(['In progress', 'Past orders']);
        expect(links).toEqual(['/orders/order-2', '/orders/order-1']);
        expect(element.querySelector('a.row')?.getAttribute('aria-label')).toBe(
            'Pizzeria Vesa, order UB-4822, Preparing',
        );
    });

    it('asks a signed-out customer to sign in', async () => {
        const orders = new StubOrdersApi();
        orders.failure = AccountFailure.SessionEnded;

        const { element } = await render(orders);

        const signIn = element.querySelector('a[appButton]');
        expect(element.querySelector('h2')?.textContent).toBe('Sign in to see your orders');
        const signInLink = signIn?.getAttribute('href');
        expect(signInLink).toBe('/sign-in');
    });

    it('says when there are no orders yet', async () => {
        const orders = new StubOrdersApi();

        const { element } = await render(orders);

        expect(element.querySelector('h2')?.textContent).toBe('No orders yet');
    });

    it('offers to try again when the orders cannot be loaded', async () => {
        const orders = new StubOrdersApi([DELIVERED]);
        orders.failure = NetworkFailure.Unavailable;
        const { fixture, element } = await render(orders);
        const failed = element.querySelector('[role="alert"]')?.textContent;
        orders.failure = undefined;

        element.querySelector<HTMLButtonElement>('button')?.click();
        await fixture.whenStable();

        expect(failed).toBe('Your orders could not be loaded.');
        const rows = element.querySelectorAll('a.row');
        expect(rows).toHaveLength(1);
    });

    it('loads the next page of orders when asked', async () => {
        const past = manyPastOrders(25);
        const orders = new StubOrdersApi(past);
        const { fixture, element } = await render(orders);
        const firstPage = element.querySelectorAll('a.row').length;

        element.querySelector<HTMLButtonElement>('button.more')?.click();
        await fixture.whenStable();

        expect(firstPage).toBe(20);
        const rows = element.querySelectorAll('a.row');
        expect(rows).toHaveLength(25);
        const moreButton = element.querySelector('button.more');
        expect(moreButton).toBeNull();
    });

    it('reads the list again when an order changes', async () => {
        const orders = new StubOrdersApi([ACTIVE, DELIVERED]);
        const { fixture, element } = await render(orders);
        const readsBefore = orders.listCount;

        orders.emit(ACTIVE);
        await fixture.whenStable();

        const rows = element.querySelectorAll('a.row');
        // Read again by the list, and by the order strip.
        expect(orders.listCount - readsBefore).toBe(2);
        expect(rows).toHaveLength(2);
    });

    it('keeps the list when reading it again fails', async () => {
        const orders = new StubOrdersApi([ACTIVE]);
        const { fixture, element } = await render(orders);
        orders.failure = NetworkFailure.Unavailable;

        orders.emit(ACTIVE);
        await fixture.whenStable();

        const rows = element.querySelectorAll('a.row');
        expect(rows).toHaveLength(1);
    });

    it('stops watching the orders when it goes', async () => {
        const orders = new StubOrdersApi([ACTIVE]);
        const { fixture } = await render(orders);

        fixture.destroy();

        expect(orders.watcherCount).toBe(1);
    });
});
