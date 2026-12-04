import { List } from 'immutable';

import type { IOrderSnapshot } from '../../application-core/orders/order-snapshot';
import { toCustomerId } from '../../domain/account/customer-id';
import { Address } from '../../domain/addresses/address';
import type { CancelledBy } from '../../domain/orders/cancelled-by';
import type { DeclineReason } from '../../domain/orders/decline-reason';
import { toOrderNumber } from '../../domain/orders/numbers';
import { Order } from '../../domain/orders/order';
import { OrderLine } from '../../domain/orders/order-line';
import { OrderStatus } from '../../domain/orders/order-status';
import { OrderVersion } from '../../domain/orders/order-version';
import { PriceBreakdown } from '../../domain/orders/price-breakdown';
import type { IStatusChange } from '../../domain/orders/status-change';
import { ItemChoice } from '../../domain/restaurants/item-choice';
import { CAESAR_SALAD, PEPPERONI, testRestaurant } from '../../domain/restaurants/menu.testing';
import { toOptionId } from '../../domain/restaurants/option-id';
import { City } from '../../domain/system/albania/city';
import { toOrderId } from '../../domain/system/ids/order-id';
import { toCount } from '../../domain/system/math/math';
import type { Money } from '../../domain/system/money/numbers';
import { toMoney } from '../../domain/system/money/numbers';
import { GeoPoint } from '../../domain/system/places/geo-point';
import { Duration } from '../../domain/system/time/duration';
import { Instant } from '../../domain/system/time/instant';

/** 19:12 in Tirana, 18:12 UTC, on 3 December 2026, when the test orders are placed. */
const PLACED_AT_MS = 1_796_321_520_000;

/** When the test orders are placed: 19:12 in Tirana on 3 December 2026. */
export const PLACED_AT = Instant.ofEpochMilliseconds(PLACED_AT_MS);

/** The test orders' numbers, fee and preparation time. */
const TEST = { number: 4821, deliveryFee: 150, preparationMinutes: 20 };

/** The test restaurant, Pizzeria Vesa. */
export const TEST_RESTAURANT = testRestaurant();

const HOME = { latitude: 41.3262, longitude: 19.8152 };

/** Where the test orders are delivered. */
export const HOME_POSITION = GeoPoint.at(HOME.latitude, HOME.longitude);

/** The moment some minutes after the test orders were placed. */
export function minutesAfterPlacing(minutes: number): Instant {
    const later = Duration.ofMinutes(minutes);
    return PLACED_AT.plus(later);
}

function choiceLine(choice: ReturnType<typeof ItemChoice.choose>, quantity: number): OrderLine {
    if (!choice.isOk) {
        throw new Error('The test choice is valid.');
    }
    const count = toCount(quantity);
    return OrderLine.ofChoice(choice.value, count);
}

/** Two medium pepperoni pizzas with olives, and one Caesar salad. */
function testLines(): List<OrderLine> {
    const pizza = ItemChoice.choose(PEPPERONI, [
        toOptionId('size-medium'),
        toOptionId('extra-olives'),
    ]);
    const salad = ItemChoice.choose(CAESAR_SALAD, []);
    const pizzaLine = choiceLine(pizza, 2);
    const saladLine = choiceLine(salad, 1);
    return List([pizzaLine, saladLine]);
}

/** What a test order may differ by. */
export interface ITestOrderFields {
    readonly id?: string;
    readonly number?: number;
    readonly payWith?: Money | null;
    readonly placedAt?: Instant;
}

/** A test order from Pizzeria Vesa, placed at 19:12. */
export function testOrder(fields: ITestOrderFields = {}): Order {
    const lines = testLines();
    const linePrices = lines.map((line) => line.linePrice());
    const fee = toMoney(TEST.deliveryFee);
    const prices = PriceBreakdown.of(linePrices, fee);
    const deliveryAddress = Address.create({
        position: HOME_POSITION,
        city: City.Tirana,
        street: 'Rruga Myslym Shyri',
        houseNumber: '24',
        floor: null,
        apartment: null,
        instructions: null,
        label: null,
    });
    return Order.create({
        id: toOrderId(fields.id ?? 'order-1'),
        number: toOrderNumber(fields.number ?? TEST.number),
        customerId: toCustomerId('demo-customer'),
        restaurantId: TEST_RESTAURANT.id,
        restaurantName: TEST_RESTAURANT.name,
        lines,
        prices,
        payWith: fields.payWith ?? null,
        noteForRestaurant: '',
        deliveryAddress,
        placedAt: fields.placedAt ?? PLACED_AT,
    });
}

/** The minutes after placing at which a test order reaches each status. */
const MINUTES_TO: Readonly<Record<OrderStatus, number>> = {
    [OrderStatus.AwaitingAcceptance]: 0,
    [OrderStatus.Preparing]: 2,
    [OrderStatus.OnTheWay]: 26,
    [OrderStatus.Delivered]: 40,
    [OrderStatus.Declined]: 2,
    [OrderStatus.Cancelled]: 1,
    [OrderStatus.ReadyForPickup]: 26,
    [OrderStatus.Collected]: 40,
};

/** How a test order has gone. */
export interface ITestSnapshotFields extends ITestOrderFields {
    /** The statuses after waiting for the restaurant, in order. */
    readonly statuses?: readonly OrderStatus[];
    readonly declineReason?: DeclineReason | null;
    readonly cancelledBy?: CancelledBy | null;
}

/**
 * A test order and its version, through the statuses given after waiting for the restaurant: 2
 * minutes to accept with 20 to prepare, picked up at 26, delivered at 40, expected at 40.
 */
export function testSnapshot(fields: ITestSnapshotFields = {}): IOrderSnapshot {
    const order = testOrder(fields);
    const statuses = [OrderStatus.AwaitingAcceptance, ...(fields.statuses ?? [])];
    const changes = statuses.map((status): IStatusChange => {
        const after = Duration.ofMinutes(MINUTES_TO[status]);
        return { status, at: order.placedAt.plus(after) };
    });
    const statusChanges = List(changes);
    const isAccepted = statuses.includes(OrderStatus.Preparing);
    const isEnded = statuses.some(
        (status) =>
            status === OrderStatus.Delivered ||
            status === OrderStatus.Declined ||
            status === OrderStatus.Cancelled,
    );
    const deliveredAfter = Duration.ofMinutes(MINUTES_TO[OrderStatus.Delivered]);
    const version = OrderVersion.create({
        orderId: order.id,
        statusChanges,
        preparationTime: isAccepted ? Duration.ofMinutes(TEST.preparationMinutes) : null,
        declineReason: fields.declineReason ?? null,
        cancelledBy: fields.cancelledBy ?? null,
        estimatedDeliveryAt: isEnded ? null : order.placedAt.plus(deliveredAfter),
    });
    return { order, version };
}
