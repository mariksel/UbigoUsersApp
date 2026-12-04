import { List } from 'immutable';

import { toCustomerId } from '../../domain/account/customer-id';
import { CancelledBy } from '../../domain/orders/cancelled-by';
import { DeclineReason } from '../../domain/orders/decline-reason';
import type { IdempotencyKey } from '../../domain/system/ids/idempotency-key';
import { toIdempotencyKey } from '../../domain/system/ids/idempotency-key';
import { toOrderNumber } from '../../domain/orders/numbers';
import { Order } from '../../domain/orders/order';
import { OrderLine } from '../../domain/orders/order-line';
import { PriceBreakdown } from '../../domain/orders/price-breakdown';
import { toMenuItemId } from '../../domain/restaurants/menu-item-id';
import { MenuOption } from '../../domain/restaurants/menu-option';
import { toOptionId } from '../../domain/restaurants/option-id';
import { toOrderId } from '../../domain/system/ids/order-id';
import { toRestaurantId } from '../../domain/system/ids/restaurant-id';
import { toCount } from '../../domain/system/math/math';
import { toMoney } from '../../domain/system/money/numbers';
import { GeoPoint } from '../../domain/system/places/geo-point';
import { Duration } from '../../domain/system/time/duration';
import type { Instant } from '../../domain/system/time/instant';
import type { IPersistedRecord } from '../system/fake-backend/store-definition';
import type { StoredObject } from '../system/fake-backend/stored-object';
import { isStoredObject, isWholeFrom } from '../system/fake-backend/stored-object';
import { fromIsoTime, isIsoTime, toIsoTime } from '../system/time/iso-time';
import type { IPersistedOrderAddress } from './persisted-order-address';
import {
    addressOfPersisted,
    isPersistedOrderAddress,
    persistedOrderAddress,
} from './persisted-order-address';
import type { IOrderTimeline } from './order-timeline';
import type { IPersistedPickupTimes } from './persisted-pickup-times';
import {
    isPersistedPickupOrAbsent,
    persistedPickupTimes,
    pickupTimesOf,
} from './persisted-pickup-times';

/**
 * The schema version of the `orders` store's records: 2 since each line keeps its 18+ mark
 * (FND-87).
 */
export const ORDERS_SCHEMA_VERSION = 2;

/** A position as stored. */
export interface IPersistedPosition {
    /** Degrees north. */
    readonly latitude: number;
    /** Degrees east. */
    readonly longitude: number;
}

/** An option of an order line as stored. */
export interface IPersistedOrderOption {
    /** The option's ID. */
    readonly id: string;
    /** Its name when ordered. */
    readonly name: string;
    /** What it added, in whole lek. */
    readonly extraLek: number;
}

/** An order line as stored. */
export interface IPersistedOrderLine {
    /** The menu item's ID. */
    readonly menuItemId: string;
    /** Its name when ordered. */
    readonly name: string;
    /** Its price before options, in whole lek. */
    readonly priceLek: number;
    /** The options chosen. */
    readonly options: readonly IPersistedOrderOption[];
    /** How many. */
    readonly quantity: number;
    /** Whether the item is marked 18+ (FND-87). */
    readonly isAgeRestricted: boolean;
}

/** An order's timeline as stored, with its times as ISO-8601 UTC. */
export interface IPersistedTimeline {
    /** When it was placed. */
    readonly placedAt: string;
    /** When the restaurant answers. */
    readonly answerAt: string;
    /** Why it declines, or null when it accepts. */
    readonly declineReason: string | null;
    /** The preparation time, in milliseconds. */
    readonly preparationMs: number;
    /** When the driver is assigned. */
    readonly driverAssignedAt: string;
    /** When the driver reaches the restaurant. */
    readonly driverAtRestaurantAt: string;
    /** When the driver picks the order up. */
    readonly pickedUpAt: string;
    /** When the driver hands it over. */
    readonly deliveredAt: string;
    /** When it was cancelled, or null. */
    readonly cancelledAt: string | null;
    /** Who cancelled it, or null. */
    readonly cancelledBy: string | null;
    /** A pickup order's own times, or null for a delivery; absent in older records, delivered. */
    readonly pickup?: IPersistedPickupTimes | null;
}

/**
 * An order as the `orders` store keeps it: what was placed, its timeline, and how far its changes
 * have been told (docs/design/data/persistence.md).
 */
export interface IPersistedOrder extends IPersistedRecord {
    /** The order's ID, the store's key. */
    readonly id: string;
    /** Its number. */
    readonly number: number;
    /** The customer who placed it. */
    readonly customerId: string;
    /** The key it was placed with, so a retry finds it. */
    readonly idempotencyKey: string;
    /** The restaurant's ID. */
    readonly restaurantId: string;
    /** The restaurant's name when placed. */
    readonly restaurantName: string;
    /** Where the restaurant is, for the driver's route. */
    readonly restaurantPosition: IPersistedPosition;
    /** The items. */
    readonly lines: readonly IPersistedOrderLine[];
    /** The items subtotal, in whole lek. */
    readonly itemsSubtotalLek: number;
    /** The delivery fee, in whole lek. */
    readonly deliveryFeeLek: number;
    /** The total, in whole lek. */
    readonly totalLek: number;
    /** What the customer will pay with, in whole lek, or null. */
    readonly payWithLek: number | null;
    /** The note for the restaurant. */
    readonly noteForRestaurant: string;
    /** The address it is delivered to, as it was when placed. */
    readonly deliveryAddress: IPersistedOrderAddress;
    /** Its timeline. */
    readonly timeline: IPersistedTimeline;
    /** How many of its status changes have been told to those watching, placing included. */
    readonly toldCount: number;
}

/** An order as the fake keeps it: what was placed, and its timeline. */
export interface IStoredOrder {
    /** What was placed. */
    readonly order: Order;
    /** Its timeline. */
    readonly timeline: IOrderTimeline;
    /** The key it was placed with. */
    readonly idempotencyKey: IdempotencyKey;
    /** Where the restaurant is. */
    readonly restaurantPosition: GeoPoint;
    /** How many of its status changes have been told to those watching, placing included. */
    readonly toldCount: number;
}

const DECLINE_REASONS: readonly string[] = Object.values(DeclineReason);
const CANCELLERS: readonly string[] = Object.values(CancelledBy);

const isText = (value: unknown): value is string => typeof value === 'string';
const isLek = (value: unknown): value is number => isWholeFrom(value, 0);
const isIsoOrNull = (value: unknown): boolean => value === null || isIsoTime(value);
const isOneOfOrNull = (value: unknown, values: readonly string[]): boolean =>
    value === null || (isText(value) && values.includes(value));

/** Whether a stored value is a position. */
export function isPersistedPosition(value: unknown): value is IPersistedPosition {
    return (
        isStoredObject(value) &&
        Number.isFinite(value['latitude']) &&
        Number.isFinite(value['longitude'])
    );
}

function isPersistedOption(value: unknown): value is IPersistedOrderOption {
    return (
        isStoredObject(value) &&
        isText(value['id']) &&
        isText(value['name']) &&
        isLek(value['extraLek'])
    );
}

/** Whether a stored value is an order line. */
export function isPersistedLine(value: unknown): value is IPersistedOrderLine {
    if (!isStoredObject(value)) {
        return false;
    }
    const { options } = value;
    return (
        isText(value['menuItemId']) &&
        isText(value['name']) &&
        isLek(value['priceLek']) &&
        isWholeFrom(value['quantity'], 1) &&
        typeof value['isAgeRestricted'] === 'boolean' &&
        Array.isArray(options) &&
        options.every(isPersistedOption)
    );
}

function isPersistedTimeline(value: unknown): value is IPersistedTimeline {
    if (!isStoredObject(value)) {
        return false;
    }
    const times = [
        'placedAt',
        'answerAt',
        'driverAssignedAt',
        'driverAtRestaurantAt',
        'pickedUpAt',
        'deliveredAt',
    ].map((key) => value[key]);
    return (
        times.every(isIsoTime) &&
        isIsoOrNull(value['cancelledAt']) &&
        isOneOfOrNull(value['declineReason'], DECLINE_REASONS) &&
        isOneOfOrNull(value['cancelledBy'], CANCELLERS) &&
        isWholeFrom(value['preparationMs'], 0) &&
        isPersistedPickupOrAbsent(value['pickup'])
    );
}

/** Whether a stored order's amounts are whole lek, and its total is its subtotal and fee. */
function hasPersistedPrices(value: StoredObject): boolean {
    const subtotal = value['itemsSubtotalLek'];
    const fee = value['deliveryFeeLek'];
    const total = value['totalLek'];
    return (
        isLek(subtotal) &&
        isLek(fee) &&
        isLek(total) &&
        total === subtotal + fee &&
        (value['payWithLek'] === null || isLek(value['payWithLek']))
    );
}

function hasPersistedLines(lines: unknown): boolean {
    return Array.isArray(lines) && lines.length > 0 && lines.every(isPersistedLine);
}

/** Whether a stored order's number, restaurant position, lines and prices are well formed. */
function hasPersistedContents(value: StoredObject): boolean {
    return (
        isWholeFrom(value['number'], 1) &&
        isPersistedPosition(value['restaurantPosition']) &&
        hasPersistedLines(value['lines']) &&
        hasPersistedPrices(value)
    );
}

/** Whether a stored value is an order at this release's schema version. */
export function isPersistedOrder(value: unknown): value is IPersistedOrder {
    if (!isStoredObject(value) || value['schemaVersion'] !== ORDERS_SCHEMA_VERSION) {
        return false;
    }
    return (
        ['id', 'customerId', 'idempotencyKey', 'restaurantId', 'restaurantName'].every((key) =>
            isText(value[key]),
        ) &&
        hasPersistedContents(value) &&
        isText(value['noteForRestaurant']) &&
        isPersistedOrderAddress(value['deliveryAddress']) &&
        isPersistedTimeline(value['timeline']) &&
        isWholeFrom(value['toldCount'], 1)
    );
}

/** A position as stored. */
export const positionOf = (position: GeoPoint): IPersistedPosition => ({
    latitude: position.latitude,
    longitude: position.longitude,
});

const isoOrNull = (moment: Instant | null): string | null =>
    moment === null ? null : toIsoTime(moment);

/** An order line as stored. */
export function persistedLine(line: OrderLine): IPersistedOrderLine {
    const options = line.options.map((option): IPersistedOrderOption => ({
        id: option.id,
        name: option.name,
        extraLek: option.extraPrice,
    }));
    return {
        menuItemId: line.menuItemId,
        name: line.name,
        priceLek: line.price,
        options: options.toArray(),
        quantity: line.quantity,
        isAgeRestricted: line.isAgeRestricted,
    };
}

/** A timeline as stored. */
export function persistedTimeline(timeline: IOrderTimeline): IPersistedTimeline {
    return {
        placedAt: toIsoTime(timeline.placedAt),
        answerAt: toIsoTime(timeline.answerAt),
        declineReason: timeline.declineReason,
        preparationMs: timeline.preparationTime.milliseconds,
        driverAssignedAt: toIsoTime(timeline.driverAssignedAt),
        driverAtRestaurantAt: toIsoTime(timeline.driverAtRestaurantAt),
        pickedUpAt: toIsoTime(timeline.pickedUpAt),
        deliveredAt: toIsoTime(timeline.deliveredAt),
        cancelledAt: isoOrNull(timeline.cancelledAt),
        cancelledBy: timeline.cancelledBy,
        pickup: persistedPickupTimes(timeline.pickup),
    };
}

/** An order as the `orders` store keeps it. */
export function persistedOrder(stored: IStoredOrder): IPersistedOrder {
    const { order, timeline } = stored;
    const lines = order.lines.map(persistedLine).toArray();
    return {
        schemaVersion: ORDERS_SCHEMA_VERSION,
        id: order.id,
        number: order.number,
        customerId: order.customerId,
        idempotencyKey: stored.idempotencyKey,
        restaurantId: order.restaurantId,
        restaurantName: order.restaurantName,
        restaurantPosition: positionOf(stored.restaurantPosition),
        lines,
        itemsSubtotalLek: order.prices.itemsSubtotal,
        deliveryFeeLek: order.prices.deliveryFee,
        totalLek: order.prices.total,
        payWithLek: order.payWith,
        noteForRestaurant: order.noteForRestaurant,
        deliveryAddress: persistedOrderAddress(order.deliveryAddress),
        timeline: persistedTimeline(timeline),
        toldCount: stored.toldCount,
    };
}

/** A stored order line as the fake reads it. */
export function lineOf(persisted: IPersistedOrderLine): OrderLine {
    const options = persisted.options.map((option) =>
        MenuOption.create({
            id: toOptionId(option.id),
            name: option.name,
            extraPrice: toMoney(option.extraLek),
        }),
    );
    return OrderLine.create({
        menuItemId: toMenuItemId(persisted.menuItemId),
        name: persisted.name,
        price: toMoney(persisted.priceLek),
        options: List(options),
        quantity: toCount(persisted.quantity),
        isAgeRestricted: persisted.isAgeRestricted,
    });
}

const instantOrNull = (text: string | null): Instant | null =>
    text === null ? null : fromIsoTime(text);

/** A stored decline reason as the fake reads it, or null for none. */
export function declineReasonOf(text: string | null): DeclineReason | null {
    const reason = Object.values(DeclineReason).find((candidate) => candidate === text);
    return reason ?? null;
}

function cancelledByOf(text: string | null): CancelledBy | null {
    const canceller = Object.values(CancelledBy).find((candidate) => candidate === text);
    return canceller ?? null;
}

/** A stored timeline as the fake reads it. */
export function timelineOf(persisted: IPersistedTimeline): IOrderTimeline {
    const timeline: IOrderTimeline = {
        placedAt: fromIsoTime(persisted.placedAt),
        answerAt: fromIsoTime(persisted.answerAt),
        declineReason: declineReasonOf(persisted.declineReason),
        preparationTime: Duration.ofMilliseconds(persisted.preparationMs),
        driverAssignedAt: fromIsoTime(persisted.driverAssignedAt),
        driverAtRestaurantAt: fromIsoTime(persisted.driverAtRestaurantAt),
        pickedUpAt: fromIsoTime(persisted.pickedUpAt),
        deliveredAt: fromIsoTime(persisted.deliveredAt),
        cancelledAt: instantOrNull(persisted.cancelledAt),
        cancelledBy: cancelledByOf(persisted.cancelledBy),
        pickup: pickupTimesOf(persisted.pickup),
    };
    return Object.freeze(timeline);
}

/** A stored order as the fake reads it. */
export function storedOrderOf(persisted: IPersistedOrder): IStoredOrder {
    const lines = persisted.lines.map(lineOf);
    const prices = PriceBreakdown.create({
        itemsSubtotal: toMoney(persisted.itemsSubtotalLek),
        deliveryFee: toMoney(persisted.deliveryFeeLek),
        total: toMoney(persisted.totalLek),
    });
    const timeline = timelineOf(persisted.timeline);
    const order = Order.create({
        id: toOrderId(persisted.id),
        number: toOrderNumber(persisted.number),
        customerId: toCustomerId(persisted.customerId),
        restaurantId: toRestaurantId(persisted.restaurantId),
        restaurantName: persisted.restaurantName,
        lines: List(lines),
        prices,
        payWith: persisted.payWithLek === null ? null : toMoney(persisted.payWithLek),
        noteForRestaurant: persisted.noteForRestaurant,
        deliveryAddress: addressOfPersisted(persisted.deliveryAddress),
        placedAt: timeline.placedAt,
    });
    const { latitude, longitude } = persisted.restaurantPosition;
    const stored: IStoredOrder = {
        order,
        timeline,
        idempotencyKey: toIdempotencyKey(persisted.idempotencyKey),
        restaurantPosition: GeoPoint.at(latitude, longitude),
        toldCount: persisted.toldCount,
    };
    return Object.freeze(stored);
}
