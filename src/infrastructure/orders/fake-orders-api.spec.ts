import { describe, expect, it } from 'vitest';

import { AccountFailure } from '../../application-core/account/account-failure';
import type { IOrderChange } from '../../application-core/orders/order-change';
import type { IOrderPage } from '../../application-core/orders/order-page';
import type { IPlaceOrderRequest } from '../../application-core/orders/order-request';
import type { IOrderSnapshot } from '../../application-core/orders/order-snapshot';
import { MANUAL_CLOCK_START } from '../../application-core/system/time/manual-clock.testing';
import { toCustomerId } from '../../domain/account/customer-id';
import { CancelledBy } from '../../domain/orders/cancelled-by';
import { DeclineReason } from '../../domain/orders/decline-reason';
import { OrderFailure } from '../../domain/orders/order-failure';
import { OrderStatus } from '../../domain/orders/order-status';
import { toMenuItemId } from '../../domain/restaurants/menu-item-id';
import type { OrderId } from '../../domain/system/ids/order-id';
import { toOrderId } from '../../domain/system/ids/order-id';
import { toRestaurantId } from '../../domain/system/ids/restaurant-id';
import { toCount } from '../../domain/system/math/math';
import { toMoney } from '../../domain/system/money/numbers';
import { NetworkFailure } from '../../domain/system/results/network-failure';
import type { Result } from '../../domain/system/results/result';
import { Duration } from '../../domain/system/time/duration';
import { ACCOUNTS_STORE, DEMO_CUSTOMER_ID } from '../account/persisted-account';
import { SampleRestaurantId } from '../restaurants/sample-restaurants';
import type { ITestOrders } from './orders.testing';
import {
    BYREK,
    DURRES_ADDRESS,
    PEPPERONI,
    placing,
    QOFTE,
    signIn,
    testOrders,
} from './orders.testing';
import { DEMO_ORDER_ID } from './sample-orders';

const SECOND = Duration.ofSeconds(1);
const ANSWER = Duration.ofSeconds(45);
const JUST_BEFORE_ANSWER = Duration.ofSeconds(44);
const AN_HOUR = Duration.ofMinutes(60);
const TEN_HOURS = Duration.ofMinutes(600);
const SETTLING_TURNS = 20;

const ZGARA_ORDER = placing(SampleRestaurantId.ZgaraEAgimit, [QOFTE]);
const VESA_ORDER = placing(SampleRestaurantId.PizzeriaVesa, [PEPPERONI], 'key-2');
const NO_ITEMS = placing(SampleRestaurantId.ByrektoreLulja, []);
const UNKNOWN_RESTAURANT_ID = toRestaurantId('nowhere');
const UNKNOWN_RESTAURANT = placing(UNKNOWN_RESTAURANT_ID);
const GONE_ITEM_ID = toMenuItemId('gone');
const GONE_ITEM = placing(SampleRestaurantId.ByrektoreLulja, [
    { ...BYREK, menuItemId: GONE_ITEM_ID },
]);
const WRONG_OPTIONS = placing(SampleRestaurantId.ByrektoreLulja, [
    { ...PEPPERONI, menuItemId: BYREK.menuItemId },
]);
const OUT_OF_RANGE: IPlaceOrderRequest = { ...placing(), deliveryAddress: DURRES_ADDRESS };
const SOMEONE_ELSE = toCustomerId('someone-else');

/** Lets every queued step of the fake, and the storage under it, finish. */
async function settle(): Promise<void> {
    for (let turn = 0; turn < SETTLING_TURNS; turn += 1) {
        await new Promise((resolve) => {
            setTimeout(resolve, 0);
        });
    }
}

function valueOf<T>(result: Result<T, `${string}.${string}`>): T {
    if (!result.isOk) {
        throw new Error(`Expected a success, not ${result.code}.`);
    }
    return result.value;
}

async function signedIn(): Promise<ITestOrders> {
    const test = testOrders();
    await signIn(test);
    return test;
}

async function placed(test: ITestOrders, request = placing()): Promise<IOrderSnapshot> {
    const result = await test.orders.placeOrder(request);
    return valueOf(result);
}

async function orderOf(test: ITestOrders, orderId: OrderId): Promise<IOrderSnapshot> {
    const result = await test.orders.getOrder(orderId);
    return valueOf(result);
}

async function statusOf(test: ITestOrders, snapshot: IOrderSnapshot): Promise<OrderStatus> {
    const found = await orderOf(test, snapshot.order.id);
    return found.version.status();
}

async function pageOf(test: ITestOrders, pageNumber: number, pageSize = 10): Promise<IOrderPage> {
    const request = { pageNumber: toCount(pageNumber), pageSize: toCount(pageSize) };
    const result = await test.orders.listOrders(request);
    return valueOf(result);
}

function failed(code: string): { isOk: false; code: string } {
    return { isOk: false, code };
}

describe('quoting', () => {
    it("prices the items at the menu's prices, with the delivery fee", async () => {
        const test = await signedIn();

        const result = await test.orders.quote(VESA_ORDER);

        const quote = valueOf(result);
        const { itemsSubtotal, deliveryFee, total } = quote.prices;
        const isRange = quote.earliestDelivery.isShorterThan(quote.latestDelivery);
        expect([itemsSubtotal, deliveryFee, total]).toEqual([2500, 150, 2650]);
        expect(quote.restaurantName).toBe('Pizzeria Vesa');
        expect(isRange).toBe(true);
    });

    it.each<[string, IPlaceOrderRequest, string]>([
        ['no items', NO_ITEMS, OrderFailure.NoItems],
        ['an unknown restaurant', UNKNOWN_RESTAURANT, OrderFailure.RestaurantNotFound],
        ['an item no longer on the menu', GONE_ITEM, OrderFailure.ItemUnavailable],
        ['options the item does not have', WRONG_OPTIONS, OrderFailure.ItemUnavailable],
        ['an address out of range', OUT_OF_RANGE, OrderFailure.OutOfRange],
    ])('refuses %s', async (_name, request, code) => {
        const test = await signedIn();

        const result = await test.orders.quote(request);

        const expected = failed(code);
        expect(result).toEqual(expected);
    });

    it('refuses a closed restaurant', async () => {
        const lateAtNight = MANUAL_CLOCK_START.plus(TEN_HOURS);
        const test = testOrders(undefined, lateAtNight);
        const request = placing();

        const result = await test.orders.quote(request);

        const expected = failed(OrderFailure.RestaurantClosed);
        expect(result).toEqual(expected);
    });

    it('fails when Demo fails the next call', async () => {
        const test = await signedIn();
        test.backend.failNextCall();
        const request = placing();

        const result = await test.orders.quote(request);

        const expected = failed(NetworkFailure.Unavailable);
        expect(result).toEqual(expected);
    });
});

describe('placing an order', () => {
    it('makes an order that waits for the restaurant', async () => {
        const test = await signedIn();

        const snapshot = await placed(test);

        const status = snapshot.version.status();
        const canCancel = snapshot.version.canBeCancelled();
        expect(status).toBe(OrderStatus.AwaitingAcceptance);
        expect(canCancel).toBe(true);
        expect(snapshot.order.customerId).toBe(DEMO_CUSTOMER_ID);
        expect(snapshot.order.noteForRestaurant).toBe('No onions, please.');
        expect(snapshot.order.prices.total).toBe(250);
    });

    it('numbers orders after those already placed', async () => {
        const test = await signedIn();

        const snapshot = await placed(test);

        expect(snapshot.order.number).toBe(2);
    });

    it('makes one order for one idempotency key, however often it is sent', async () => {
        const test = await signedIn();
        const request = placing();

        const [first, second] = await Promise.all([
            test.orders.placeOrder(request),
            test.orders.placeOrder(request),
        ]);

        const page = await pageOf(test, 1);
        const firstId = valueOf(first).order.id;
        const secondId = valueOf(second).order.id;
        expect(firstId).toBe(secondId);
        expect(page.totalCount).toBe(2);
    });

    it('keeps the amount the customer pays with, and the change due', async () => {
        const test = await signedIn();
        const payWith = toMoney(1000);
        const request = { ...placing(), payWith };

        const snapshot = await placed(test, request);

        const change = snapshot.order.changeDue();
        expect(snapshot.order.payWith).toBe(1000);
        expect(change).toBe(750);
    });

    it('refuses an amount to pay with below the total', async () => {
        const test = await signedIn();
        const payWith = toMoney(200);
        const request = { ...placing(), payWith };

        const result = await test.orders.placeOrder(request);

        const expected = failed(OrderFailure.PayWithTooLow);
        expect(result).toEqual(expected);
    });

    it('needs sign-in', async () => {
        const test = testOrders();
        const request = placing();

        const result = await test.orders.placeOrder(request);

        const expected = failed(AccountFailure.SessionEnded);
        expect(result).toEqual(expected);
    });

    it('refuses a session the backend has ended', async () => {
        const test = await signedIn();
        const accounts = test.backend.store(ACCOUNTS_STORE);
        const [account] = await accounts.getAll();
        await accounts.put({ ...account!, sessionIds: [] });
        const request = placing();

        const result = await test.orders.placeOrder(request);

        const expected = failed(AccountFailure.SessionEnded);
        expect(result).toEqual(expected);
    });

    it('refuses an address out of range, and makes no order', async () => {
        const test = await signedIn();

        const result = await test.orders.placeOrder(OUT_OF_RANGE);

        const page = await pageOf(test, 1);
        const expected = failed(OrderFailure.OutOfRange);
        expect(result).toEqual(expected);
        expect(page.totalCount).toBe(1);
    });

    it('fails when Demo fails the next call', async () => {
        const test = await signedIn();
        test.backend.failNextCall();
        const request = placing();

        const result = await test.orders.placeOrder(request);

        const expected = failed(NetworkFailure.Unavailable);
        expect(result).toEqual(expected);
    });

    it('lets several orders be in progress at once', async () => {
        const test = await signedIn();
        await placed(test);
        await placed(test, VESA_ORDER);

        const page = await pageOf(test, 1);

        const active = page.items.filter((item) => item.version.isActive());
        expect(active).toHaveLength(2);
    });
});

describe("the restaurant's answer", () => {
    it.each<[string, Duration, OrderStatus]>([
        ['waits until 45 s', JUST_BEFORE_ANSWER, OrderStatus.AwaitingAcceptance],
        ['accepts at 45 s', ANSWER, OrderStatus.Preparing],
    ])('%s', async (_name, after, expected) => {
        const test = await signedIn();
        const snapshot = await placed(test);
        test.clock.advanceBy(after);

        const status = await statusOf(test, snapshot);

        expect(status).toBe(expected);
    });

    it('comes with the preparation time', async () => {
        const test = await signedIn();
        const snapshot = await placed(test);
        test.clock.advanceBy(ANSWER);

        const found = await orderOf(test, snapshot.order.id);

        expect(found.version.preparationTime?.milliseconds).toBe(600_000);
    });

    it('is a decline from Zgara e Agimit, always', async () => {
        const test = await signedIn();
        const snapshot = await placed(test, ZGARA_ORDER);
        test.clock.advanceBy(ANSWER);

        const { version } = await orderOf(test, snapshot.order.id);

        const status = version.status();
        expect(status).toBe(OrderStatus.Declined);
        expect(version.declineReason).toBe(DeclineReason.KitchenBusy);
    });

    it('is a decline for the next order only, when Demo asks', async () => {
        const test = await signedIn();
        test.orders.declineNextOrder();
        const first = await placed(test);
        const second = await placed(test, VESA_ORDER);
        test.clock.advanceBy(ANSWER);

        const firstStatus = await statusOf(test, first);
        const secondStatus = await statusOf(test, second);

        const isStillAsked = test.orders.isNextOrderDeclined();
        expect([firstStatus, secondStatus]).toEqual([OrderStatus.Declined, OrderStatus.Preparing]);
        expect(isStillAsked).toBe(false);
    });

    it('moves on to delivery by itself, with each change kept with its time', async () => {
        const test = await signedIn();
        const snapshot = await placed(test);
        test.clock.advanceBy(AN_HOUR);

        const found = await orderOf(test, snapshot.order.id);

        const statuses = found.version.statusChanges.map((change) => change.status).toArray();
        expect(statuses).toEqual([
            OrderStatus.AwaitingAcceptance,
            OrderStatus.Preparing,
            OrderStatus.OnTheWay,
            OrderStatus.Delivered,
        ]);
    });
});

describe('cancelling', () => {
    it('cancels while the order waits for the restaurant', async () => {
        const test = await signedIn();
        const snapshot = await placed(test);
        test.clock.advanceBy(JUST_BEFORE_ANSWER);

        const result = await test.orders.cancelOrder(snapshot.order.id);

        const { version } = valueOf(result);
        const status = version.status();
        expect(status).toBe(OrderStatus.Cancelled);
        expect(version.cancelledBy).toBe(CancelledBy.Customer);
    });

    it('is refused once the restaurant has answered', async () => {
        const test = await signedIn();
        const snapshot = await placed(test);
        test.clock.advanceBy(ANSWER);

        const result = await test.orders.cancelOrder(snapshot.order.id);

        const expected = failed(OrderFailure.CannotCancel);
        expect(result).toEqual(expected);
    });

    it("is refused for another customer's order", async () => {
        const test = await signedIn();
        const snapshot = await placed(test);
        await signIn(test, SOMEONE_ELSE);

        const result = await test.orders.cancelOrder(snapshot.order.id);

        const expected = failed(OrderFailure.NotFound);
        expect(result).toEqual(expected);
    });

    it('by support cancels an accepted order', async () => {
        const test = await signedIn();
        const snapshot = await placed(test);
        test.clock.advanceBy(ANSWER);

        const result = await test.orders.cancelAsSupport(snapshot.order.id);

        expect(valueOf(result).version.cancelledBy).toBe(CancelledBy.Support);
    });

    it('by support is refused for an unknown order', async () => {
        const test = await signedIn();
        const orderId = toOrderId('unknown');

        const result = await test.orders.cancelAsSupport(orderId);

        const expected = failed(OrderFailure.NotFound);
        expect(result).toEqual(expected);
    });
});

describe('advancing an order', () => {
    it('brings its next status at once', async () => {
        const test = await signedIn();
        const snapshot = await placed(test);

        const result = await test.orders.advanceOrder(snapshot.order.id);

        const status = valueOf(result).version.status();
        expect(status).toBe(OrderStatus.Preparing);
    });

    it('takes a preparing order on the way, driver and all, with one press', async () => {
        const test = await signedIn();
        const snapshot = await placed(test);
        test.clock.advanceBy(ANSWER);

        const result = await test.orders.advanceOrder(snapshot.order.id);

        const status = valueOf(result).version.status();
        expect(status).toBe(OrderStatus.OnTheWay);
    });

    it('is refused once the order has ended', async () => {
        const test = await signedIn();

        const result = await test.orders.advanceOrder(DEMO_ORDER_ID);

        const expected = failed(OrderFailure.NothingToAdvance);
        expect(result).toEqual(expected);
    });
});

describe('the history', () => {
    it('lists active orders first, then past ones, newest first, in pages', async () => {
        const test = await signedIn();
        const first = await placed(test);
        test.clock.advanceBy(SECOND);
        const second = await placed(test, VESA_ORDER);

        const pageOne = await pageOf(test, 1, 2);
        const pageTwo = await pageOf(test, 2, 2);

        const items = [...pageOne.items, ...pageTwo.items];
        const ids = items.map((item) => item.order.id);
        expect(ids).toEqual([second.order.id, first.order.id, DEMO_ORDER_ID]);
        expect(pageTwo.totalCount).toBe(3);
    });

    it("holds the demo customer's delivered order, as its receipt shows it", async () => {
        const test = await signedIn();

        const { order, version } = await orderOf(test, DEMO_ORDER_ID);

        const status = version.status();
        expect(order.restaurantName).toBe('Kodra Burger Co.');
        expect(order.lines.size).toBe(2);
        expect(order.deliveryAddress.label).toBe('Home');
        expect(status).toBe(OrderStatus.Delivered);
    });

    it('needs sign-in', async () => {
        const test = testOrders();
        const request = { pageNumber: toCount(1), pageSize: toCount(5) };

        const result = await test.orders.listOrders(request);

        const expected = failed(AccountFailure.SessionEnded);
        expect(result).toEqual(expected);
    });

    it('fails when Demo fails the next call', async () => {
        const test = await signedIn();
        test.backend.failNextCall();
        const request = { pageNumber: toCount(1), pageSize: toCount(5) };

        const result = await test.orders.listOrders(request);

        const expected = failed(NetworkFailure.Unavailable);
        expect(result).toEqual(expected);
    });
});

describe('surviving a restart', () => {
    it('keeps orders, which have moved on while the app was closed', async () => {
        const test = await signedIn();
        const snapshot = await placed(test);
        await test.backend.close();
        const closedAt = test.clock.now();

        const reopened = testOrders(test.factory, closedAt);
        await signIn(reopened);
        reopened.clock.advanceBy(ANSWER);
        const status = await statusOf(reopened, snapshot);

        expect(status).toBe(OrderStatus.Preparing);
    });
});

describe('watching orders', () => {
    async function watched(test: ITestOrders): Promise<IOrderChange[]> {
        const changes: IOrderChange[] = [];
        test.orders.watchOrders((change) => {
            changes.push(change);
        });
        await settle();
        return changes;
    }

    const told = (changes: readonly IOrderChange[]): (string | boolean)[][] =>
        changes.map((change) => [change.status, change.isCatchUp]);

    it("tells each of the customer's status changes as its time comes", async () => {
        const test = await signedIn();
        const changes = await watched(test);
        await placed(test);
        await settle();

        test.scheduler.advanceBy(AN_HOUR);
        await settle();

        const statuses = told(changes);
        expect(statuses).toEqual([
            [OrderStatus.Preparing, false],
            [OrderStatus.OnTheWay, false],
            [OrderStatus.Delivered, false],
        ]);
    });

    it('tells changes that came while no one watched as catch-ups', async () => {
        const test = await signedIn();
        await placed(test);
        test.clock.advanceBy(ANSWER);

        const changes = await watched(test);

        const statuses = told(changes);
        expect(statuses).toEqual([[OrderStatus.Preparing, true]]);
    });

    it('tells a cancel at once', async () => {
        const test = await signedIn();
        const changes = await watched(test);
        const snapshot = await placed(test);

        await test.orders.cancelOrder(snapshot.order.id);
        await settle();

        const statuses = changes.map((change) => change.status);
        expect(statuses).toEqual([OrderStatus.Cancelled]);
    });

    it("does not tell another customer's changes", async () => {
        const test = await signedIn();
        await placed(test);
        await signIn(test, SOMEONE_ELSE);
        const changes = await watched(test);

        test.scheduler.advanceBy(AN_HOUR);
        await settle();

        expect(changes).toEqual([]);
    });

    it('stops telling once stopped', async () => {
        const test = await signedIn();
        const changes: IOrderChange[] = [];
        const watch = test.orders.watchOrders((change) => {
            changes.push(change);
        });
        await placed(test);
        watch.stop();

        test.scheduler.advanceBy(AN_HOUR);
        await settle();

        expect(changes).toEqual([]);
    });
});

describe('deleting an account', () => {
    it.each<[string, Duration, boolean]>([
        ['is stopped by an order in progress', SECOND, true],
        ['is not stopped once it is delivered', AN_HOUR, false],
    ])('%s', async (_name, after, isExpected) => {
        const test = await signedIn();
        await placed(test);
        test.clock.advanceBy(after);

        const hasActive = await test.orders.hasActiveOrder(DEMO_CUSTOMER_ID);

        expect(hasActive).toBe(isExpected);
    });

    it("keeps the customer's past orders", async () => {
        const test = await signedIn();

        await test.orders.eraseCustomer();

        const result = await test.orders.getOrder(DEMO_ORDER_ID);
        expect(result.isOk).toBe(true);
    });
});

describe('a reset', () => {
    it('brings back the sample orders, and forgets a decline asked for', async () => {
        const test = await signedIn();
        test.orders.declineNextOrder();
        await placed(test);

        await test.backend.reset();
        await signIn(test);

        const page = await pageOf(test, 1);
        const isStillAsked = test.orders.isNextOrderDeclined();
        expect(page.totalCount).toBe(1);
        expect(isStillAsked).toBe(false);
    });
});
