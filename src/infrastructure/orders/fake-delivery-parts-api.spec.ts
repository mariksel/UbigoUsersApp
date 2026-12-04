import { describe, expect, it } from 'vitest';

import { AccountFailure } from '../../application-core/account/account-failure';
import type { IDeliveryParts, IPartSnapshot } from '../../application-core/orders/delivery-parts';
import type {
    IAddOnRequest,
    IAddToDeliveryRequest,
    IPlaceDeliveryRequest,
} from '../../application-core/orders/delivery-request';
import type { IOrderSnapshot } from '../../application-core/orders/order-snapshot';
import { CancelledBy } from '../../domain/orders/cancelled-by';
import { DeclineReason } from '../../domain/orders/decline-reason';
import { OrderFailure } from '../../domain/orders/order-failure';
import { OrderStatus } from '../../domain/orders/order-status';
import { PartFailure } from '../../domain/orders/parts/part-failure';
import { PartStatus } from '../../domain/orders/parts/part-status';
import { toMenuItemId } from '../../domain/restaurants/menu-item-id';
import { toIdempotencyKey } from '../../domain/system/ids/idempotency-key';
import type { OrderId } from '../../domain/system/ids/order-id';
import type { RestaurantId } from '../../domain/system/ids/restaurant-id';
import { toRestaurantId } from '../../domain/system/ids/restaurant-id';
import { toCount } from '../../domain/system/math/math';
import { toMoney } from '../../domain/system/money/numbers';
import { NetworkFailure } from '../../domain/system/results/network-failure';
import type { Result } from '../../domain/system/results/result';
import { Duration } from '../../domain/system/time/duration';
import { required } from '../../domain/system/validation/required';
import type { Instant } from '../../domain/system/time/instant';
import { SampleRestaurantId, SampleShopId } from '../restaurants/sample-restaurants';
import { DELIVERY_PARTS_STORE } from './delivery-parts-store';
import type { ITestDeliveries } from './delivery-parts.testing';
import { FRIES, MISO, placingDelivery, testDeliveries } from './delivery-parts.testing';
import type { IStoredDelivery } from './stored-delivery';
import {
    BYREK,
    PEPPERONI,
    placing,
    QOFTE,
    signIn,
    SOMEONE_ELSE,
    ZGARA_ORDER,
} from './orders.testing';

const { ByrektoreLulja, KodraBurgerCo, HanaSushiBar, ZgaraEAgimit, PizzeriaVesa } =
    SampleRestaurantId;
const SECOND = Duration.ofSeconds(1);
const ANSWER = Duration.ofSeconds(45);
const MINUTE = Duration.ofMinutes(1);
const AN_HOUR = Duration.ofMinutes(60);
const FIVE_MINUTES = Duration.ofMinutes(5);
const ELEVEN_MINUTES = Duration.ofMinutes(11);
const THIRTY_MINUTES = Duration.ofMinutes(30);
const UNKNOWN_RESTAURANT = toRestaurantId('nowhere');
const GONE_ITEM = toMenuItemId('gone');

const LULJA_AND_KODRA = placingDelivery([
    [KodraBurgerCo, [FRIES]],
    [ByrektoreLulja, [BYREK]],
]);
const THREE = placingDelivery([
    [ByrektoreLulja, [BYREK]],
    [KodraBurgerCo, [FRIES]],
    [HanaSushiBar, [MISO]],
]);
const ZGARA_AND_KODRA = placingDelivery([
    [ZgaraEAgimit, [QOFTE]],
    [KodraBurgerCo, [FRIES]],
]);

function valueOf<T>(result: Result<T, `${string}.${string}`>): T {
    if (!result.isOk) {
        throw new Error(`Expected a success, not ${result.code}.`);
    }
    return result.value;
}

const failed = (code: string): { isOk: false; code: string } => ({ isOk: false, code });

async function signedIn(): Promise<ITestDeliveries> {
    const test = testDeliveries();
    await signIn(test);
    return test;
}

async function placed(
    test: ITestDeliveries,
    request: IPlaceDeliveryRequest = THREE,
): Promise<IDeliveryParts> {
    const result = await test.deliveries.placeDelivery(request);
    return valueOf(result);
}

async function partsAfter(
    test: ITestDeliveries,
    orderId: OrderId,
    after: Duration,
): Promise<IDeliveryParts> {
    test.clock.advanceBy(after);
    const result = await test.deliveries.getDeliveryParts(orderId);
    return valueOf(result);
}

async function deliveryFor(test: ITestDeliveries, orderId: OrderId): Promise<IStoredDelivery> {
    const stored = await test.orders.storedOrder(orderId);
    const found = required(stored, 'The stored order');
    return test.deliveries.deliveryOf(found);
}

async function orderOf(test: ITestDeliveries, orderId: OrderId): Promise<IOrderSnapshot> {
    const result = await test.orders.getOrder(orderId);
    return valueOf(result);
}

function partFrom(parts: IDeliveryParts, restaurantId: RestaurantId): IPartSnapshot {
    const found = parts.parts.find((snapshot) => snapshot.part.restaurantId === restaurantId);
    if (found === undefined) {
        throw new Error(`No part from ${restaurantId}.`);
    }
    return found;
}

const statusesOf = (parts: IDeliveryParts): readonly PartStatus[] =>
    parts.parts.map((snapshot) => snapshot.version!.status);

const amountsOf = (parts: IDeliveryParts): readonly number[] => [
    parts.prices.itemsSubtotal,
    parts.prices.deliveryFee,
    parts.prices.total,
];

function addingOn(
    restaurantId: RestaurantId,
    items: IAddOnRequest['items'],
    confirmedArrivalAt: Instant | null = null,
    key = 'add-1',
): IAddToDeliveryRequest {
    return { restaurantId, items, confirmedArrivalAt, idempotencyKey: toIdempotencyKey(key) };
}

const LULJA_ORDER = placing();
const ONLY_ZGARA = placingDelivery([[ZgaraEAgimit, [QOFTE]]]);
const ADD_FRIES = addingOn(KodraBurgerCo, [FRIES]);
const ADD_MISO = addingOn(HanaSushiBar, [MISO]);
const ADD_QOFTE = addingOn(ZgaraEAgimit, [QOFTE]);
const ADD_UNKNOWN = addingOn(UNKNOWN_RESTAURANT, [FRIES]);
const ADD_VESA = addingOn(PizzeriaVesa, [PEPPERONI]);
const { ElektroShkendija } = SampleShopId;
const CHARGER = {
    menuItemId: toMenuItemId('shkendija-usb-c-charger'),
    optionIds: [],
    quantity: toCount(1),
};
const ADD_CHARGER = addingOn(ElektroShkendija, [CHARGER]);

/** A single order from Byrektore Lulja, placed through the Orders fake, and accepted. */
async function acceptedLulja(test: ITestDeliveries): Promise<OrderId> {
    const result = await test.orders.placeOrder(LULJA_ORDER);
    const snapshot = valueOf(result);
    test.clock.advanceBy(ANSWER);
    return snapshot.order.id;
}

describe('placing a delivery from several restaurants', () => {
    it('checks out once, with each part waiting for its restaurant', async () => {
        const test = await signedIn();

        const parts = await placed(test);

        const order = await orderOf(test, parts.orderId);
        const statuses = statusesOf(parts);
        expect(statuses).toEqual([PartStatus.Waiting, PartStatus.Waiting, PartStatus.Waiting]);
        const status = order.version.status();
        expect(status).toBe(OrderStatus.AwaitingAcceptance);
        expect(order.order.restaurantId).toBe(ByrektoreLulja);
        expect(order.order.lines.size).toBe(3);
        expect(parts.estimatedDeliveryAt).toEqual(order.version.estimatedDeliveryAt);
    });

    it("charges the first restaurant's fee and 100 ALL for each other", async () => {
        const test = await signedIn();

        const parts = await placed(test);

        const order = await orderOf(test, parts.orderId);
        const amounts = amountsOf(parts);
        expect(amounts).toEqual([750, 300, 1050]);
        expect(order.order.prices.total).toBe(1050);
    });

    it('counts as one order', async () => {
        const test = await signedIn();
        await placed(test);

        const page = await test.orders.listOrders({
            pageNumber: toCount(1),
            pageSize: toCount(10),
        });

        const value = valueOf(page);
        expect(value.totalCount).toBe(2);
    });

    it('visits the stops in the order that makes the route shortest, not the cart’s', async () => {
        const test = await signedIn();

        const parts = await placed(test, LULJA_AND_KODRA);

        expect(parts.stopOrder).toEqual([ByrektoreLulja, KodraBurgerCo]);
    });

    it('visits three stops in the shortest order', async () => {
        const test = await signedIn();

        const parts = await placed(test);

        expect(parts.stopOrder).toEqual([ByrektoreLulja, KodraBurgerCo, HanaSushiBar]);
    });

    it.each<[string, IPlaceDeliveryRequest, string]>([
        ['no parts', placingDelivery([]), OrderFailure.NoItems],
        [
            'an unknown restaurant',
            placingDelivery([[UNKNOWN_RESTAURANT, [BYREK]]]),
            OrderFailure.RestaurantNotFound,
        ],
        [
            'an unknown restaurant after a known one',
            placingDelivery([
                [ByrektoreLulja, [BYREK]],
                [UNKNOWN_RESTAURANT, [BYREK]],
            ]),
            OrderFailure.RestaurantNotFound,
        ],
        [
            'a fourth restaurant',
            placingDelivery([
                [ByrektoreLulja, [BYREK]],
                [KodraBurgerCo, [FRIES]],
                [HanaSushiBar, [MISO]],
                [PizzeriaVesa, [PEPPERONI]],
            ]),
            PartFailure.TooManyRestaurants,
        ],
        [
            'the same restaurant twice',
            placingDelivery([
                [ByrektoreLulja, [BYREK]],
                [ByrektoreLulja, [BYREK]],
            ]),
            PartFailure.RestaurantRepeated,
        ],
        [
            'a part with an item no longer on the menu',
            placingDelivery([
                [ByrektoreLulja, [BYREK]],
                [KodraBurgerCo, [{ ...FRIES, menuItemId: GONE_ITEM }]],
            ]),
            OrderFailure.ItemUnavailable,
        ],
        [
            'a part with no items',
            placingDelivery([
                [ByrektoreLulja, [BYREK]],
                [KodraBurgerCo, []],
            ]),
            OrderFailure.NoItems,
        ],
        [
            'a restaurant more than 2 km from the first',
            placingDelivery([
                [HanaSushiBar, [MISO]],
                [ElektroShkendija, [CHARGER]],
            ]),
            PartFailure.RestaurantTooFar,
        ],
        [
            'paying with less than the total',
            { ...THREE, payWith: toMoney(1000) },
            OrderFailure.PayWithTooLow,
        ],
    ])('refuses %s, and makes nothing', async (_name, request, code) => {
        const test = await signedIn();

        const result = await test.deliveries.placeDelivery(request);

        const page = await test.orders.listOrders({
            pageNumber: toCount(1),
            pageSize: toCount(10),
        });
        const expectedFailure = failed(code);
        expect(result).toEqual(expectedFailure);
        const value = valueOf(page);
        expect(value.totalCount).toBe(1);
    });

    it('refuses a customer whose session has ended', async () => {
        const test = testDeliveries();

        const result = await test.deliveries.placeDelivery(THREE);

        const expectedFailure = failed(AccountFailure.SessionEnded);
        expect(result).toEqual(expectedFailure);
    });

    it('honours "fail the next call"', async () => {
        const test = await signedIn();
        test.backend.failNextCall();

        const result = await test.deliveries.placeDelivery(THREE);

        const expectedFailure = failed(NetworkFailure.Unavailable);
        expect(result).toEqual(expectedFailure);
    });

    it('gives the delivery already placed for a repeated idempotency key', async () => {
        const test = await signedIn();
        const first = await placed(test);

        const again = await placed(test);

        const page = await test.orders.listOrders({
            pageNumber: toCount(1),
            pageSize: toCount(10),
        });
        expect(again.orderId).toBe(first.orderId);
        const value = valueOf(page);
        expect(value.totalCount).toBe(2);
    });

    it('keeps the delivery when the app is opened again', async () => {
        const test = await signedIn();
        const parts = await placed(test);
        const reopened = testDeliveries(test.factory);
        await signIn(reopened);

        const result = await reopened.deliveries.getDeliveryParts(parts.orderId);

        const value = valueOf(result);
        expect(value.stopOrder).toEqual(parts.stopOrder);
    });
});

describe('resetting demo data', () => {
    it('empties the delivery parts with the orders', async () => {
        const test = await signedIn();
        const parts = await placed(test);

        await test.backend.reset();

        const store = test.backend.store(DELIVERY_PARTS_STORE);
        const record = await store.get(parts.orderId);
        const isOwnRoute = await test.deliveries.hasOwnRoute(parts.orderId);
        expect(record).toBeUndefined();
        expect(isOwnRoute).toBe(false);
    });
});

describe("a delivery's timing", () => {
    it('times each restaurant so its food is ready as the driver collects it', async () => {
        const test = await signedIn();
        const parts = await placed(test);
        const delivery = await deliveryFor(test, parts.orderId);

        const waits = delivery.plan.stops.map((stop) => {
            const part = delivery.parts.find(
                (each) => each.part.restaurantId === stop.restaurantId,
            );
            const found = required(part, 'The part of a stop');
            const readyAt = stop.preparationStartsAt.plus(found.preparationTime);
            return stop.pickUpAt.since(readyAt).milliseconds;
        });
        expect(waits).toEqual([0, 0, 0]);
    });

    it('moves each part on: preparing once accepted, picked up at its stop', async () => {
        const test = await signedIn();
        const parts = await placed(test);
        const delivery = await deliveryFor(test, parts.orderId);
        const [first] = delivery.plan.stops;
        const firstPickUp = required(first, 'The first stop').pickUpAt;

        const accepted = await partsAfter(test, parts.orderId, ANSWER);
        test.clock.setTo(firstPickUp);
        const collecting = await partsAfter(test, parts.orderId, Duration.none);

        const statuses = statusesOf(accepted);
        expect(statuses).toEqual([
            PartStatus.Preparing,
            PartStatus.Preparing,
            PartStatus.Preparing,
        ]);
        const part = partFrom(accepted, HanaSushiBar);
        expect(part.version!.preparationTime).toEqual(THIRTY_MINUTES);
        const statuses2 = statusesOf(collecting);
        expect(statuses2).toEqual([
            PartStatus.PickedUp,
            PartStatus.Preparing,
            PartStatus.Preparing,
        ]);
    });

    it('is on the way once every stop is collected, and delivered in one drop', async () => {
        const test = await signedIn();
        const parts = await placed(test);
        const delivery = await deliveryFor(test, parts.orderId);
        const last = delivery.plan.stops.at(-1);
        const lastPickUp = required(last, 'The last stop').pickUpAt;

        test.clock.setTo(lastPickUp);
        const onTheWay = await orderOf(test, parts.orderId);
        test.clock.setTo(delivery.plan.deliveredAt);
        const delivered = await orderOf(test, parts.orderId);
        const deliveredParts = await partsAfter(test, parts.orderId, Duration.none);

        const status = onTheWay.version.status();
        expect(status).toBe(OrderStatus.OnTheWay);
        const status2 = delivered.version.status();
        expect(status2).toBe(OrderStatus.Delivered);
        expect(deliveredParts.estimatedDeliveryAt).toBeNull();
        const statuses = statusesOf(deliveredParts);
        expect(statuses).toEqual([PartStatus.PickedUp, PartStatus.PickedUp, PartStatus.PickedUp]);
    });
});

describe('a part declined', () => {
    it('drops out with its reason while the rest goes ahead, re-based on the next', async () => {
        const test = await signedIn();
        const parts = await placed(test, ZGARA_AND_KODRA);

        const answered = await partsAfter(test, parts.orderId, ANSWER);

        const order = await orderOf(test, parts.orderId);
        const zgara = partFrom(answered, ZgaraEAgimit).version!;
        expect(zgara.status).toBe(PartStatus.Declined);
        expect(zgara.declineReason).toBe(DeclineReason.KitchenBusy);
        const status = order.version.status();
        expect(status).toBe(OrderStatus.Preparing);
        const amounts = amountsOf(answered);
        expect(amounts).toEqual([250, 150, 400]);
        expect(answered.stopOrder).toEqual([KodraBurgerCo]);
    });

    it('declines the delivery when every part is declined', async () => {
        const test = await signedIn();
        const parts = await placed(test, ONLY_ZGARA);
        test.clock.advanceBy(ANSWER);

        const order = await orderOf(test, parts.orderId);

        const status = order.version.status();
        expect(status).toBe(OrderStatus.Declined);
        expect(order.version.declineReason).toBe(DeclineReason.KitchenBusy);
    });

    it('declines the delivery when the parts left are declined after others were cancelled', async () => {
        const test = await signedIn();
        const parts = await placed(test, ZGARA_AND_KODRA);
        await test.deliveries.cancelPart(parts.orderId, KodraBurgerCo);
        test.clock.advanceBy(ANSWER);

        const order = await orderOf(test, parts.orderId);

        const status = order.version.status();
        expect(status).toBe(OrderStatus.Declined);
    });
});

describe('cancelling a part', () => {
    it('drops it while it waits, and works the price and route out again', async () => {
        const test = await signedIn();
        const parts = await placed(test);

        const result = await test.deliveries.cancelPart(parts.orderId, ByrektoreLulja);

        const cancelled = valueOf(result);
        const lulja = partFrom(cancelled, ByrektoreLulja).version!;
        expect(lulja.status).toBe(PartStatus.Cancelled);
        expect(lulja.cancelledBy).toBe(CancelledBy.Customer);
        const amounts = amountsOf(cancelled);
        expect(amounts).toEqual([600, 250, 850]);
        expect(cancelled.stopOrder).toEqual([KodraBurgerCo, HanaSushiBar]);
        const before = required(parts.estimatedDeliveryAt, 'The first estimate');
        const after = required(cancelled.estimatedDeliveryAt, 'The new estimate');
        const isLater = after.isAfter(before);
        expect(isLater).toBe(false);
    });

    it('refuses once its restaurant has answered', async () => {
        const test = await signedIn();
        const parts = await placed(test);
        test.clock.advanceBy(ANSWER);

        const result = await test.deliveries.cancelPart(parts.orderId, ByrektoreLulja);

        const expectedFailure = failed(PartFailure.CannotCancelPart);
        expect(result).toEqual(expectedFailure);
    });

    it('refuses a restaurant with no part in the delivery', async () => {
        const test = await signedIn();
        const parts = await placed(test);

        const result = await test.deliveries.cancelPart(parts.orderId, PizzeriaVesa);

        const expectedFailure = failed(PartFailure.PartNotFound);
        expect(result).toEqual(expectedFailure);
    });

    it('cancels the delivery when every part is cancelled', async () => {
        const test = await signedIn();
        const parts = await placed(test, LULJA_AND_KODRA);
        await test.deliveries.cancelPart(parts.orderId, KodraBurgerCo);

        await test.deliveries.cancelPart(parts.orderId, ByrektoreLulja);

        const order = await orderOf(test, parts.orderId);
        test.clock.advanceBy(AN_HOUR);
        const later = await orderOf(test, parts.orderId);
        const status = order.version.status();
        expect(status).toBe(OrderStatus.Cancelled);
        expect(order.version.cancelledBy).toBe(CancelledBy.Customer);
        const status2 = later.version.status();
        expect(status2).toBe(OrderStatus.Cancelled);
    });

    it('cancels every part with the whole delivery', async () => {
        const test = await signedIn();
        const parts = await placed(test);
        await test.orders.cancelOrder(parts.orderId);

        const cancelled = await partsAfter(test, parts.orderId, Duration.none);

        const statuses = statusesOf(cancelled);
        expect(statuses).toEqual([
            PartStatus.Cancelled,
            PartStatus.Cancelled,
            PartStatus.Cancelled,
        ]);
    });

    it.each<[string, (test: ITestDeliveries) => Promise<void>, string]>([
        [
            'the session has ended',
            (test): Promise<void> => test.sessions.clearSession(),
            AccountFailure.SessionEnded,
        ],
        [
            'the network is down',
            (test): Promise<void> => {
                test.backend.failNextCall();
                return Promise.resolve();
            },
            NetworkFailure.Unavailable,
        ],
    ])('refuses when %s', async (_name, arrange, code) => {
        const test = await signedIn();
        const parts = await placed(test);
        await arrange(test);

        const result = await test.deliveries.cancelPart(parts.orderId, ByrektoreLulja);

        const expectedFailure = failed(code);

        expect(result).toEqual(expectedFailure);
    });
});

describe("a single restaurant's order", () => {
    it('has one part, read from the order', async () => {
        const test = await signedIn();
        const result = await test.orders.placeOrder(LULJA_ORDER);
        const orderId = valueOf(result).order.id;

        const accepted = await partsAfter(test, orderId, ANSWER);

        const statuses = statusesOf(accepted);
        expect(statuses).toEqual([PartStatus.Preparing]);
        expect(accepted.stopOrder).toEqual([ByrektoreLulja]);
        const amounts = amountsOf(accepted);
        expect(amounts).toEqual([150, 100, 250]);
    });

    it("is not found for another customer's order", async () => {
        const test = await signedIn();
        const result = await test.orders.placeOrder(LULJA_ORDER);
        const orderId = valueOf(result).order.id;
        await signIn(test, SOMEONE_ELSE);

        const read = await test.deliveries.getDeliveryParts(orderId);

        const expectedFailure = failed(OrderFailure.NotFound);
        expect(read).toEqual(expectedFailure);
    });

    it('can be cancelled as its one part while it waits', async () => {
        const test = await signedIn();
        const result = await test.orders.placeOrder(LULJA_ORDER);
        const orderId = valueOf(result).order.id;

        await test.deliveries.cancelPart(orderId, ByrektoreLulja);

        const order = await orderOf(test, orderId);
        const status = order.version.status();
        expect(status).toBe(OrderStatus.Cancelled);
    });
});

describe('adding to a placed delivery', () => {
    it("quotes another restaurant's items with the surcharge and the new arrival", async () => {
        const test = await signedIn();
        const orderId = await acceptedLulja(test);
        const before = await orderOf(test, orderId);

        const result = await test.deliveries.quoteAddOn(orderId, ADD_FRIES);

        const quote = valueOf(result);
        expect(quote.part.restaurantName).toBe('Kodra Burger Co.');
        expect([quote.prices.itemsSubtotal, quote.prices.deliveryFee]).toEqual([400, 200]);
        expect(quote.currentDeliveryAt).toEqual(before.version.estimatedDeliveryAt);
        const isLater = quote.estimatedDeliveryAt.isAfter(quote.currentDeliveryAt);
        expect(isLater).toBe(true);
        expect(quote.shouldConfirm).toBe(false);
    });

    it('adds without asking when the delivery is at most 5 minutes later, as a new part', async () => {
        const test = await signedIn();
        const orderId = await acceptedLulja(test);

        const result = await test.deliveries.addToDelivery(orderId, ADD_FRIES);

        const added = valueOf(result);
        const order = await orderOf(test, orderId);
        const kodra = partFrom(added, KodraBurgerCo);
        expect(kodra.version!.status).toBe(PartStatus.Waiting);
        const wasAddedOn = kodra.part.wasAddedOn();
        expect(wasAddedOn).toBe(true);
        expect(added.stopOrder).toEqual([ByrektoreLulja, KodraBurgerCo]);
        expect(order.version.estimatedDeliveryAt).toEqual(added.estimatedDeliveryAt);
    });

    it('lets the added part be answered, and cancelled while it waits', async () => {
        const test = await signedIn();
        const orderId = await acceptedLulja(test);
        await test.deliveries.addToDelivery(orderId, ADD_FRIES);

        const cancelled = await test.deliveries.cancelPart(orderId, KodraBurgerCo);

        const parts = valueOf(cancelled);
        const part = partFrom(parts, KodraBurgerCo);
        expect(part.version!.status).toBe(PartStatus.Cancelled);
        expect(parts.stopOrder).toEqual([ByrektoreLulja]);
        const amounts = amountsOf(parts);
        expect(amounts).toEqual([150, 100, 250]);
    });

    it('answers the added part 45 seconds after it is added', async () => {
        const test = await signedIn();
        const orderId = await acceptedLulja(test);
        await test.deliveries.addToDelivery(orderId, ADD_FRIES);

        const answered = await partsAfter(test, orderId, ANSWER);

        const part = partFrom(answered, KodraBurgerCo);
        expect(part.version!.status).toBe(PartStatus.Preparing);
    });

    it('asks for confirmation when the delivery would be more than 5 minutes later', async () => {
        const test = await signedIn();
        const orderId = await acceptedLulja(test);
        const request = addingOn(HanaSushiBar, [MISO]);

        const quoted = await test.deliveries.quoteAddOn(orderId, request);
        const quote = valueOf(quoted);
        const unconfirmed = await test.deliveries.addToDelivery(orderId, request);
        const earlier = quote.estimatedDeliveryAt.minus(SECOND);
        const confirmingEarlier = addingOn(HanaSushiBar, [MISO], earlier);
        const tooEarly = await test.deliveries.addToDelivery(orderId, confirmingEarlier);

        const later = quote.estimatedDeliveryAt.since(quote.currentDeliveryAt);
        const isLonger = later.isLongerThan(FIVE_MINUTES);
        expect(isLonger).toBe(true);
        expect(quote.shouldConfirm).toBe(true);
        const expectedFailure = failed(PartFailure.LaterArrivalNotConfirmed);
        expect(unconfirmed).toEqual(expectedFailure);
        expect(tooEarly).toEqual(expectedFailure);
    });

    it('re-times the whole delivery once the customer confirms the later arrival', async () => {
        const test = await signedIn();
        const orderId = await acceptedLulja(test);
        const quoted = await test.deliveries.quoteAddOn(orderId, ADD_MISO);
        const quote = valueOf(quoted);

        const confirming = addingOn(HanaSushiBar, [MISO], quote.estimatedDeliveryAt);
        const result = await test.deliveries.addToDelivery(orderId, confirming);

        const order = await orderOf(test, orderId);
        const value = valueOf(result);
        expect(value.estimatedDeliveryAt).toEqual(quote.estimatedDeliveryAt);
        expect(order.version.estimatedDeliveryAt).toEqual(quote.estimatedDeliveryAt);
    });

    it('adds nothing more for a repeated idempotency key', async () => {
        const test = await signedIn();
        const orderId = await acceptedLulja(test);
        await test.deliveries.addToDelivery(orderId, ADD_FRIES);

        const again = await test.deliveries.addToDelivery(orderId, ADD_FRIES);

        const value = valueOf(again);
        expect(value.parts).toHaveLength(2);
    });

    it('quotes a part its restaurant will decline as going ahead, until it answers', async () => {
        const test = await signedIn();
        const orderId = await acceptedLulja(test);
        const quoted = await test.deliveries.quoteAddOn(orderId, ADD_QOFTE);
        const { estimatedDeliveryAt } = valueOf(quoted);
        const request = addingOn(ZgaraEAgimit, [QOFTE], estimatedDeliveryAt);
        await test.deliveries.addToDelivery(orderId, request);

        const answered = await partsAfter(test, orderId, ANSWER);

        const part = partFrom(answered, ZgaraEAgimit);
        expect(part.version!.status).toBe(PartStatus.Declined);
        const amounts = amountsOf(answered);
        expect(amounts).toEqual([150, 100, 250]);
    });

    it.each<[string, (test: ITestDeliveries) => Promise<OrderId>]>([
        [
            'while the order waits for its restaurant',
            async (test): Promise<OrderId> => {
                const result = await test.orders.placeOrder(LULJA_ORDER);
                return valueOf(result).order.id;
            },
        ],
        [
            'once the driver has picked up the first restaurant’s food',
            async (test): Promise<OrderId> => {
                const orderId = await acceptedLulja(test);
                test.clock.advanceBy(ELEVEN_MINUTES);
                return orderId;
            },
        ],
        [
            'once the order is declined',
            async (test): Promise<OrderId> => {
                const result = await test.orders.placeOrder(ZGARA_ORDER);
                test.clock.advanceBy(ANSWER);
                return valueOf(result).order.id;
            },
        ],
    ])('refuses %s', async (_name, arrange) => {
        const test = await signedIn();
        const orderId = await arrange(test);

        const result = await test.deliveries.quoteAddOn(orderId, ADD_FRIES);

        const expectedFailure = failed(PartFailure.CannotAddOn);
        expect(result).toEqual(expectedFailure);
    });

    it.each<[string, IAddToDeliveryRequest, string]>([
        ['an unknown restaurant', ADD_UNKNOWN, OrderFailure.RestaurantNotFound],
        [
            'a restaurant already in it',
            addingOn(ByrektoreLulja, [BYREK]),
            PartFailure.RestaurantRepeated,
        ],
        [
            'an item no longer on the menu',
            addingOn(KodraBurgerCo, [{ ...FRIES, menuItemId: GONE_ITEM }]),
            OrderFailure.ItemUnavailable,
        ],
    ])('refuses %s', async (_name, request, code) => {
        const test = await signedIn();
        const orderId = await acceptedLulja(test);

        const result = await test.deliveries.addToDelivery(orderId, request);

        const expectedFailure = failed(code);

        expect(result).toEqual(expectedFailure);
    });

    it('refuses a restaurant more than 2 km from the placed order’s, adding nothing', async () => {
        const test = await signedIn();
        const hana = placing(HanaSushiBar, [MISO]);
        const placedHana = await test.orders.placeOrder(hana);
        const orderId = valueOf(placedHana).order.id;
        test.clock.advanceBy(ANSWER);

        const result = await test.deliveries.addToDelivery(orderId, ADD_CHARGER);

        const parts = await test.deliveries.getDeliveryParts(orderId);
        const kept = valueOf(parts).parts;
        expect(result).toEqual({ isOk: false, code: PartFailure.RestaurantTooFar });
        expect(kept).toHaveLength(1);
    });

    it('leaves the parts and the arrival as they were when a later arrival is refused', async () => {
        const test = await signedIn();
        const orderId = await acceptedLulja(test);
        const before = await test.deliveries.getDeliveryParts(orderId);

        const refused = await test.deliveries.addToDelivery(orderId, ADD_MISO);

        const after = await test.deliveries.getDeliveryParts(orderId);
        const stored = await test.backend.store(DELIVERY_PARTS_STORE).get(orderId);
        const [was, is] = [before, after].map(valueOf);
        expect(refused).toEqual({ isOk: false, code: PartFailure.LaterArrivalNotConfirmed });
        expect(is?.parts).toEqual(was?.parts);
        expect(is?.estimatedDeliveryAt).toEqual(was?.estimatedDeliveryAt);
        expect(stored).toBeUndefined();
    });

    it('refuses a fourth restaurant', async () => {
        const test = await signedIn();
        const parts = await placed(test);
        test.clock.advanceBy(ANSWER);

        const result = await test.deliveries.quoteAddOn(parts.orderId, ADD_VESA);

        const expectedFailure = failed(PartFailure.TooManyRestaurants);
        expect(result).toEqual(expectedFailure);
    });

    it.each<[string, (test: ITestDeliveries) => Promise<void>, string]>([
        [
            'the session has ended',
            (test): Promise<void> => test.sessions.clearSession(),
            AccountFailure.SessionEnded,
        ],
        [
            'the network is down',
            (test): Promise<void> => {
                test.backend.failNextCall();
                return Promise.resolve();
            },
            NetworkFailure.Unavailable,
        ],
    ])('refuses when %s', async (_name, arrange, code) => {
        const test = await signedIn();
        const orderId = await acceptedLulja(test);
        await arrange(test);

        const quoted = await test.deliveries.quoteAddOn(orderId, ADD_FRIES);

        const expectedFailure = failed(code);

        expect(quoted).toEqual(expectedFailure);
    });

    it('refuses to add when the network is down', async () => {
        const test = await signedIn();
        const orderId = await acceptedLulja(test);
        test.backend.failNextCall();

        const result = await test.deliveries.addToDelivery(orderId, ADD_FRIES);

        const expectedFailure = failed(NetworkFailure.Unavailable);
        expect(result).toEqual(expectedFailure);
    });
});

describe('several deliveries at once', () => {
    it('move on each on its own', async () => {
        const test = await signedIn();
        const first = await placed(test);
        test.clock.advanceBy(MINUTE);
        const second = await placed(test, {
            ...LULJA_AND_KODRA,
            idempotencyKey: toIdempotencyKey('delivery-2'),
        });

        const firstParts = await partsAfter(test, first.orderId, Duration.none);
        const secondParts = await partsAfter(test, second.orderId, Duration.none);

        const statuses = statusesOf(firstParts);
        expect(statuses).toEqual([
            PartStatus.Preparing,
            PartStatus.Preparing,
            PartStatus.Preparing,
        ]);
        const statuses2 = statusesOf(secondParts);
        expect(statuses2).toEqual([PartStatus.Waiting, PartStatus.Waiting]);
    });
});

describe('the limit of five orders in progress (FND-64, U152)', () => {
    /** Places single orders from Byrektore Lulja, each under its own key. */
    async function placeSingles(test: ITestDeliveries, count: number): Promise<void> {
        const keys = Array.from({ length: count }, (_, index) => `single-${index}`);
        for (const key of keys) {
            const request = placing(ByrektoreLulja, [BYREK], key);
            const result = await test.orders.placeOrder(request);
            valueOf(result);
        }
    }

    it('refuses a delivery placed directly while five are in progress', async () => {
        const test = await signedIn();
        await placeSingles(test, 5);

        const result = await test.deliveries.placeDelivery(THREE);

        expect(result).toEqual({ isOk: false, code: OrderFailure.TooManyInProgress });
    });

    it('takes a delivery as the fifth, counting it as one order', async () => {
        const test = await signedIn();
        await placeSingles(test, 4);

        const fifth = await test.deliveries.placeDelivery(THREE);
        const single = placing(ByrektoreLulja, [BYREK], 'sixth');
        const sixth = await test.orders.placeOrder(single);

        expect(fifth.isOk).toBe(true);
        expect(sixth).toEqual({ isOk: false, code: OrderFailure.TooManyInProgress });
    });

    it('gives the delivery already placed for a repeated key, even at the limit', async () => {
        const test = await signedIn();
        await placeSingles(test, 4);
        const first = await test.deliveries.placeDelivery(THREE);
        await test.orders.placeOrder(LULJA_ORDER);

        const again = await test.deliveries.placeDelivery(THREE);

        const [placedFirst, placedAgain] = [first, again].map(valueOf);
        expect(placedAgain?.orderId).toBe(placedFirst?.orderId);
    });
});

describe('reading a delivery’s parts', () => {
    it('honours "fail the next call", then reads as before', async () => {
        const test = await signedIn();
        const parts = await placed(test);
        test.backend.failNextCall();

        const failedRead = await test.deliveries.getDeliveryParts(parts.orderId);
        const again = await test.deliveries.getDeliveryParts(parts.orderId);

        const read = valueOf(again);
        expect(failedRead).toEqual({ isOk: false, code: NetworkFailure.Unavailable });
        expect(read.parts).toEqual(parts.parts);
    });
});
