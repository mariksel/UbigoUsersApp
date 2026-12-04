import { describe, expect, it } from 'vitest';

import type { IPlaceOrderRequest } from '../../application-core/orders/order-request';
import type { IOrderSnapshot } from '../../application-core/orders/order-snapshot';
import type { PlaceOrderFailure } from '../../application-core/orders/orders-api';
import { OrderFailure } from '../../domain/orders/order-failure';
import type { OrderId } from '../../domain/system/ids/order-id';
import { toOrderId } from '../../domain/system/ids/order-id';
import type { Result } from '../../domain/system/results/result';
import { Duration } from '../../domain/system/time/duration';
import { required } from '../../domain/system/validation/required';
import { SampleRestaurantId } from '../restaurants/sample-restaurants';
import { arrangements, slotAt, valueOf } from './arrangements.testing';
import { countsTowardLimit, MOST_ORDERS_IN_PROGRESS } from './order-limit';
import type { IStoredOrder } from './persisted-order';
import type { ITestOrders } from './orders.testing';
import { BYREK, placing, QOFTE, signIn, SOMEONE_ELSE, testOrders } from './orders.testing';

const AN_HOUR = Duration.ofMinutes(60);
const AFTER_ANSWER = Duration.ofSeconds(46);

async function signedIn(): Promise<ITestOrders> {
    const test = testOrders();
    await signIn(test);
    return test;
}

/** Places orders from Byrektore Lulja, each under its own key. */
async function placeMany(test: ITestOrders, keys: readonly string[]): Promise<void> {
    for (const key of keys) {
        const request = placing(SampleRestaurantId.ByrektoreLulja, [BYREK], key);
        const result = await test.orders.placeOrder(request);
        if (!result.isOk) {
            throw new Error(`Expected order ${key} to be placed, not ${result.code}.`);
        }
    }
}

const FIVE = ['a', 'b', 'c', 'd', 'e'];
const FOUR = ['b', 'c', 'd', 'e'];
const TOO_MANY = { isOk: false, code: OrderFailure.TooManyInProgress };

function placeSixth(
    test: ITestOrders,
    key = 'f',
): Promise<Result<IOrderSnapshot, PlaceOrderFailure>> {
    const request: IPlaceOrderRequest = placing(SampleRestaurantId.ByrektoreLulja, [BYREK], key);
    return test.orders.placeOrder(request);
}

describe('the limit of orders in progress', () => {
    it('is five', () => {
        expect(MOST_ORDERS_IN_PROGRESS).toBe(5);
    });

    it('lets a customer have five orders in progress', async () => {
        const test = await signedIn();
        await placeMany(test, FOUR);

        const fifth = await placeSixth(test, 'a');

        expect(fifth.isOk).toBe(true);
    });

    it('refuses a sixth while five are in progress', async () => {
        const test = await signedIn();
        await placeMany(test, FIVE);

        const sixth = await placeSixth(test);

        expect(sixth).toEqual(TOO_MANY);
    });

    it('takes a scheduled order while five are in progress (U210)', async () => {
        const test = await signedIn();
        await placeMany(test, FIVE);
        const request = placing(SampleRestaurantId.ByrektoreLulja, [BYREK], 'f');
        const later = arrangements({ slot: slotAt(15) });

        const scheduled = await test.orders.placeOrder({ ...request, arrangements: later });

        expect(scheduled.isOk).toBe(true);
    });

    it('takes another once one is delivered', async () => {
        const test = await signedIn();
        await placeMany(test, FIVE);
        test.clock.advanceBy(AN_HOUR);

        const sixth = await placeSixth(test);

        expect(sixth.isOk).toBe(true);
    });

    it('takes another once one is cancelled', async () => {
        const test = await signedIn();
        await placeMany(test, FOUR);
        const first = await placeSixth(test, 'first');
        await test.orders.cancelOrder(first.isOk ? first.value.order.id : toOrderId('none'));

        const sixth = await placeSixth(test);

        expect(sixth.isOk).toBe(true);
    });

    it('takes another once one is declined', async () => {
        const test = await signedIn();
        await placeMany(test, FOUR);
        const zgara = placing(SampleRestaurantId.ZgaraEAgimit, [QOFTE], 'zgara');
        await test.orders.placeOrder(zgara);
        test.clock.advanceBy(AFTER_ANSWER);

        const sixth = await placeSixth(test);

        expect(sixth.isOk).toBe(true);
    });

    it("does not count another customer's orders", async () => {
        const test = await signedIn();
        await placeMany(test, FIVE);
        await signIn(test, SOMEONE_ELSE);

        const first = await placeSixth(test);

        expect(first.isOk).toBe(true);
    });

    it('still gives a placed order back for its key', async () => {
        const test = await signedIn();
        await placeMany(test, FIVE);

        const retry = await placeSixth(test, 'a');

        expect(retry.isOk).toBe(true);
    });
});

/** The orders scheduled, as a test sets them from the order it placed. */
type ScheduledOf = (orderId: OrderId) => ReadonlySet<OrderId>;
const notScheduled: ScheduledOf = () => new Set();
const scheduledNow: ScheduledOf = (orderId) => new Set([orderId]);
const AT_ONCE = Duration.ofSeconds(0);

/** A byrek order placed now, as the fake keeps it. */
async function placedOrder(test: ITestOrders): Promise<IStoredOrder> {
    const request = placing(SampleRestaurantId.ByrektoreLulja, [BYREK], 'a');
    const placed = await test.orders.placeOrder(request);
    const snapshot = valueOf(placed);
    const stored = await test.orders.storedOrder(snapshot.order.id);
    return required(stored, 'the order placed');
}

describe('an order counting toward the limit', () => {
    it.each<[string, ScheduledOf, Duration, boolean]>([
        ['waiting for its restaurant', notScheduled, AT_ONCE, true],
        ['scheduled, waiting for its restaurant', scheduledNow, AT_ONCE, false],
        ['scheduled, once its restaurant accepts it', scheduledNow, AFTER_ANSWER, true],
    ])('counts when %s: %s', async (_name, scheduledOf, after, isCounted) => {
        const test = await signedIn();
        const stored = await placedOrder(test);
        const scheduled = scheduledOf(stored.order.id);
        const at = test.clock.now().plus(after);

        const isCounting = countsTowardLimit(stored, at, scheduled);

        expect(isCounting).toBe(isCounted);
    });
});
