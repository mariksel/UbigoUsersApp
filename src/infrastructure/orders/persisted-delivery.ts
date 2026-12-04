import { List } from 'immutable';

import { toCustomerId } from '../../domain/account/customer-id';
import { CancelledBy } from '../../domain/orders/cancelled-by';
import { DeclineReason } from '../../domain/orders/decline-reason';
import { DeliveryPart } from '../../domain/orders/parts/delivery-part';
import { toIdempotencyKey } from '../../domain/system/ids/idempotency-key';
import { toOrderId } from '../../domain/system/ids/order-id';
import { toRestaurantId } from '../../domain/system/ids/restaurant-id';
import { toMoney } from '../../domain/system/money/numbers';
import { GeoPoint } from '../../domain/system/places/geo-point';
import { Duration } from '../../domain/system/time/duration';
import type { Instant } from '../../domain/system/time/instant';
import type { IPersistedRecord } from '../system/fake-backend/store-definition';
import type { StoredObject } from '../system/fake-backend/stored-object';
import { isStoredObject, isWholeFrom } from '../system/fake-backend/stored-object';
import { fromIsoTime, isIsoTime, toIsoTime } from '../system/time/iso-time';
import type { IDeliveryPlan, IPlannedStop } from './delivery-plan';
import type { IPersistedOrderLine, IPersistedPosition } from './persisted-order';
import {
    declineReasonOf,
    isPersistedLine,
    isPersistedPosition,
    lineOf,
    persistedLine,
    positionOf,
} from './persisted-order';
import type { IStoredDelivery, IStoredPart } from './stored-delivery';

/**
 * The schema version of the `delivery-parts` store's records: 2 since a part keeps who cancelled
 * it, as a part emptied by sold-out items is cancelled as the restaurant's doing (U194); 3 since
 * each line keeps its 18+ mark (FND-87).
 */
export const DELIVERY_PARTS_SCHEMA_VERSION = 3;

/** One restaurant's part as stored. */
export interface IPersistedPart {
    /** The restaurant or shop. */
    readonly restaurantId: string;
    /** Its name when the part was ordered. */
    readonly restaurantName: string;
    /** Where the driver collects it. */
    readonly position: IPersistedPosition;
    /** Its items at the prices charged. */
    readonly lines: readonly IPersistedOrderLine[];
    /** When it was added after placing, as ISO-8601 UTC text, or null. */
    readonly addedAt: string | null;
    /** How long its restaurant takes to prepare it, in milliseconds. */
    readonly preparationMs: number;
    /** Its restaurant's normal delivery fee to the address, in whole lek. */
    readonly deliveryFeeLek: number;
    /** When its restaurant answers. */
    readonly answerAt: string;
    /** Why its restaurant declines it, or null. */
    readonly declineReason: string | null;
    /** When it was cancelled on its own, or null. */
    readonly cancelledAt: string | null;
    /** Who cancelled it on its own, a `CancelledBy` value, or null exactly when not cancelled. */
    readonly cancelledBy: string | null;
}

/** One planned stop as stored. */
export interface IPersistedStop {
    /** The restaurant or shop collected from. */
    readonly restaurantId: string;
    /** When the driver arrives. */
    readonly arriveAt: string;
    /** When the driver collects and leaves. */
    readonly pickUpAt: string;
    /** When the restaurant starts preparing. */
    readonly preparationStartsAt: string;
}

/** A delivery's route as stored. */
export interface IPersistedPlan {
    /** When the driver is assigned. */
    readonly driverAssignedAt: string;
    /** The stops, in the order visited. */
    readonly stops: readonly IPersistedStop[];
    /** When it is handed over. */
    readonly deliveredAt: string;
}

/** A delivery's parts as the `delivery-parts` store keeps them, keyed by the order's ID. */
export interface IPersistedDelivery extends IPersistedRecord {
    /** The order. */
    readonly orderId: string;
    /** The customer who placed it. */
    readonly customerId: string;
    /** Where its driver sets off from. */
    readonly driverStart: IPersistedPosition;
    /** Its parts, in the order placed then added. */
    readonly parts: readonly IPersistedPart[];
    /** Its route as planned. */
    readonly plan: IPersistedPlan;
    /** The idempotency keys of the additions made. */
    readonly addOnKeys: readonly string[];
}

const DECLINE_REASONS: readonly string[] = Object.values(DeclineReason);
const CANCELLERS: readonly string[] = Object.values(CancelledBy);

const isText = (value: unknown): value is string => typeof value === 'string';
const isIsoOrNull = (value: unknown): boolean => value === null || isIsoTime(value);
const isListOf = (value: unknown, isItem: (item: unknown) => boolean): boolean =>
    Array.isArray(value) && value.every(isItem);
const isFilledListOf = (value: unknown, isItem: (item: unknown) => boolean): boolean =>
    isListOf(value, isItem) && Array.isArray(value) && value.length > 0;
const isDeclineReasonOrNull = (value: unknown): boolean =>
    value === null || (isText(value) && DECLINE_REASONS.includes(value));

/** Whether a stored part's cancellation is whole: a time and who, or neither. */
function hasCancellation(value: StoredObject): boolean {
    const cancelledAt = value['cancelledAt'];
    const cancelledBy = value['cancelledBy'];
    if (cancelledAt === null || cancelledBy === null) {
        return cancelledAt === cancelledBy;
    }
    return isIsoTime(cancelledAt) && isText(cancelledBy) && CANCELLERS.includes(cancelledBy);
}

function isPersistedPart(value: unknown): value is IPersistedPart {
    if (!isStoredObject(value)) {
        return false;
    }
    const hasPlace =
        isText(value['restaurantId']) &&
        isText(value['restaurantName']) &&
        isPersistedPosition(value['position']) &&
        isFilledListOf(value['lines'], isPersistedLine);
    return hasPlace && hasPartTiming(value);
}

/** Whether a stored part's times, fee and answer are well formed. */
function hasPartTiming(value: StoredObject): boolean {
    return (
        isIsoOrNull(value['addedAt']) &&
        isWholeFrom(value['preparationMs'], 0) &&
        isWholeFrom(value['deliveryFeeLek'], 0) &&
        isIsoTime(value['answerAt']) &&
        isDeclineReasonOrNull(value['declineReason']) &&
        hasCancellation(value)
    );
}

function isPersistedStop(value: unknown): value is IPersistedStop {
    return (
        isStoredObject(value) &&
        isText(value['restaurantId']) &&
        ['arriveAt', 'pickUpAt', 'preparationStartsAt'].every((key) => isIsoTime(value[key]))
    );
}

function isPersistedPlan(value: unknown): value is IPersistedPlan {
    if (!isStoredObject(value)) {
        return false;
    }
    return (
        isIsoTime(value['driverAssignedAt']) &&
        isIsoTime(value['deliveredAt']) &&
        isListOf(value['stops'], isPersistedStop)
    );
}

/** Whether a stored value is a delivery's parts at this release's schema version. */
export function isPersistedDelivery(value: unknown): value is IPersistedDelivery {
    if (!isStoredObject(value) || value['schemaVersion'] !== DELIVERY_PARTS_SCHEMA_VERSION) {
        return false;
    }
    return (
        isText(value['orderId']) &&
        isText(value['customerId']) &&
        isPersistedPosition(value['driverStart']) &&
        isFilledListOf(value['parts'], isPersistedPart) &&
        isPersistedPlan(value['plan']) &&
        isListOf(value['addOnKeys'], isText)
    );
}

const isoOrNull = (moment: Instant | null): string | null =>
    moment === null ? null : toIsoTime(moment);

const instantOrNull = (text: string | null): Instant | null =>
    text === null ? null : fromIsoTime(text);

function persistedPart(stored: IStoredPart): IPersistedPart {
    const { part } = stored;
    const lines = part.lines.map(persistedLine);
    return {
        restaurantId: part.restaurantId,
        restaurantName: part.restaurantName,
        position: positionOf(part.position),
        lines: lines.toArray(),
        addedAt: isoOrNull(part.addedAt),
        preparationMs: stored.preparationTime.milliseconds,
        deliveryFeeLek: stored.deliveryFee,
        answerAt: toIsoTime(stored.answerAt),
        declineReason: stored.declineReason,
        cancelledAt: isoOrNull(stored.cancelledAt),
        cancelledBy: stored.cancelledAt === null ? null : stored.cancelledBy,
    };
}

const persistedStop = (stop: IPlannedStop): IPersistedStop => ({
    restaurantId: stop.restaurantId,
    arriveAt: toIsoTime(stop.arriveAt),
    pickUpAt: toIsoTime(stop.pickUpAt),
    preparationStartsAt: toIsoTime(stop.preparationStartsAt),
});

/** A delivery's parts as the `delivery-parts` store keeps them. */
export function persistedDelivery(delivery: IStoredDelivery): IPersistedDelivery {
    const { plan } = delivery;
    return {
        schemaVersion: DELIVERY_PARTS_SCHEMA_VERSION,
        orderId: delivery.orderId,
        customerId: delivery.customerId,
        driverStart: positionOf(delivery.driverStart),
        parts: delivery.parts.map(persistedPart),
        plan: {
            driverAssignedAt: toIsoTime(plan.driverAssignedAt),
            stops: plan.stops.map(persistedStop),
            deliveredAt: toIsoTime(plan.deliveredAt),
        },
        addOnKeys: [...delivery.addOnKeys],
    };
}

const pointOf = (position: IPersistedPosition): GeoPoint =>
    GeoPoint.at(position.latitude, position.longitude);

/** Who cancelled a stored part, or null. */
const cancelledByOf = (text: string | null): CancelledBy | null =>
    Object.values(CancelledBy).find((value) => value === text) ?? null;

function storedPartOf(persisted: IPersistedPart): IStoredPart {
    const lines = persisted.lines.map(lineOf);
    const part = DeliveryPart.create({
        restaurantId: toRestaurantId(persisted.restaurantId),
        restaurantName: persisted.restaurantName,
        position: pointOf(persisted.position),
        lines: List(lines),
        addedAt: instantOrNull(persisted.addedAt),
    });
    return Object.freeze({
        part,
        preparationTime: Duration.ofMilliseconds(persisted.preparationMs),
        deliveryFee: toMoney(persisted.deliveryFeeLek),
        answerAt: fromIsoTime(persisted.answerAt),
        declineReason: declineReasonOf(persisted.declineReason),
        cancelledAt: instantOrNull(persisted.cancelledAt),
        cancelledBy: cancelledByOf(persisted.cancelledBy),
    });
}

const stopOf = (persisted: IPersistedStop): IPlannedStop =>
    Object.freeze({
        restaurantId: toRestaurantId(persisted.restaurantId),
        arriveAt: fromIsoTime(persisted.arriveAt),
        pickUpAt: fromIsoTime(persisted.pickUpAt),
        preparationStartsAt: fromIsoTime(persisted.preparationStartsAt),
    });

/** A delivery's stored parts as the fake reads them. */
export function storedDeliveryOf(persisted: IPersistedDelivery): IStoredDelivery {
    const stops = persisted.plan.stops.map(stopOf);
    const plan: IDeliveryPlan = {
        driverAssignedAt: fromIsoTime(persisted.plan.driverAssignedAt),
        stops: Object.freeze(stops),
        deliveredAt: fromIsoTime(persisted.plan.deliveredAt),
    };
    const parts = persisted.parts.map(storedPartOf);
    const addOnKeys = persisted.addOnKeys.map(toIdempotencyKey);
    return Object.freeze({
        orderId: toOrderId(persisted.orderId),
        customerId: toCustomerId(persisted.customerId),
        driverStart: pointOf(persisted.driverStart),
        parts: Object.freeze(parts),
        plan: Object.freeze(plan),
        addOnKeys: Object.freeze(addOnKeys),
    });
}
