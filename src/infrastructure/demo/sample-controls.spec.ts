import { describe, expect, it } from 'vitest';

import { FixedRandomSource } from '../../application-core/system/randomness/fixed-random-source.testing';
import { testAccount } from '../account/account.testing';
import { DEMO_CUSTOMER_ID, DEMO_PHONE_NUMBER } from '../account/persisted-account';
import type { ITestOrders } from '../orders/orders.testing';
import { signIn, testOrders } from '../orders/orders.testing';
import { DEMO_HOME_ADDRESS } from '../orders/sample-orders';
import { AccountDemoHooks } from './account-demo-hooks';
import { OrdersDemoHooks } from './orders-demo-hooks';

/** The mockups' sample order: 2,600 ALL of pizzas, a 650 ALL salad, and a 150 ALL fee. */
const SAMPLE_TOTAL = 3400;
const SAMPLE_ITEMS = 3;

/** Fractions that draw a different idempotency key from the Orders fake's own draws. */
const KEY_DRAWS = [0.1, 0.3, 0.7, 0.9];

/** The Orders demo hooks over a real Orders fake. */
function ordersHooks(test: ITestOrders): OrdersDemoHooks {
    const random = new FixedRandomSource(KEY_DRAWS);
    return new OrdersDemoHooks(test.orders, test.backend, random);
}

describe("the Orders demo hooks' sample order", () => {
    it('places the mockups’ Pizzeria Vesa order to the demo Home address, paid in cash', async () => {
        const test = testOrders();
        await signIn(test);
        const hooks = ordersHooks(test);

        const outcome = await hooks.placeSampleOrder();

        const [placed] = await hooks.ordersInProgress();
        const order = placed!.order;
        const itemCount = order.lines.reduce((sum, line) => sum + line.quantity, 0);
        expect(outcome.isOk).toBe(true);
        expect(order.restaurantName).toBe('Pizzeria Vesa');
        expect(itemCount).toBe(SAMPLE_ITEMS);
        expect(order.prices.total).toBe(SAMPLE_TOTAL);
        expect(order.payWith).toBeNull();
        expect(order.deliveryAddress).toEqual(DEMO_HOME_ADDRESS);
    });

    it('leaves the "fail the next call" switch for the screens', async () => {
        const test = testOrders();
        await signIn(test);
        const hooks = ordersHooks(test);
        test.backend.failNextCall();

        const outcome = await hooks.placeSampleOrder();

        const isFailing = test.backend.isNextCallFailing();
        expect(outcome.isOk).toBe(true);
        expect(isFailing).toBe(true);
    });

    it('says the session ended when no one is signed in', async () => {
        const test = testOrders();
        const hooks = ordersHooks(test);

        const outcome = await hooks.placeSampleOrder();

        expect(outcome).toEqual({ isOk: false, code: 'session.ended' });
    });
});

describe("the Account demo hooks' sign-in", () => {
    it('signs the demo customer in and keeps the session on the device', async () => {
        const account = testAccount();
        const hooks = new AccountDemoHooks(account.inbox, account.auth, account.sessions);

        const outcome = await hooks.signInAsDemoCustomer();

        const session = await account.sessions.readSession();
        expect(outcome.isOk).toBe(true);
        expect(session?.customerId).toBe(DEMO_CUSTOMER_ID);
        expect(session?.phoneNumber.international).toBe(DEMO_PHONE_NUMBER);
    });

    it('sends no SMS code and leaves the "fail the next call" switch for the screens', async () => {
        const account = testAccount();
        const hooks = new AccountDemoHooks(account.inbox, account.auth, account.sessions);
        account.backend.failNextCall();

        await hooks.signInAsDemoCustomer();

        const isFailing = account.backend.isNextCallFailing();
        expect(account.received).toEqual([]);
        expect(isFailing).toBe(true);
    });
});
