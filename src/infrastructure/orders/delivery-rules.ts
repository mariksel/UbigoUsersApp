import { List } from 'immutable';

import type { IDeliveryParts, IPartSnapshot } from '../../application-core/orders/delivery-parts';
import { CancelledBy } from '../../domain/orders/cancelled-by';
import { isActiveStatus } from '../../domain/orders/order-status';
import { DeliveryPart } from '../../domain/orders/parts/delivery-part';
import { hasPartDropped, PartStatus } from '../../domain/orders/parts/part-status';
import { PartVersion } from '../../domain/orders/parts/part-version';
import { PriceBreakdown } from '../../domain/orders/price-breakdown';
import type { RestaurantId } from '../../domain/system/ids/restaurant-id';
import { NO_MONEY } from '../../domain/system/money/money';
import type { GeoPoint } from '../../domain/system/places/geo-point';
import type { Instant } from '../../domain/system/time/instant';
import { laterOf } from '../../domain/system/time/instant';
import { Fulfilment } from '../../domain/orders/pricing/fulfilment';
import { UBIGO_STORE_ID } from '../restaurants/ubigo-store';
import type { IPricedStop } from './pricing-rules';
import { deliveryFeeOf } from './pricing-rules';
import type { IDeliveryPlan, IPlannedStop, IStopToTime } from './delivery-plan';
import type { IOrderTimeline } from './order-timeline';
import { statusAt } from './order-timeline';
import type { IStoredOrder } from './persisted-order';
import type { IStoredDelivery, IStoredPart } from './stored-delivery';

/**
 * Whether a part is planned to go ahead: the customer has not cancelled it and its restaurant
 * will accept it. The route leaves out the others, since a part's restaurant answers before a
 * driver could reach its stop (FND-59, FND-61).
 */
export const isPlannedAhead = (stored: IStoredPart): boolean =>
    stored.cancelledAt === null && stored.declineReason === null;

/**
 * Whether a part is Ubigo's products, served from a warehouse: a free extra stop that neither
 * accepts nor declines and has no status of its own (FND-97, U161, U217).
 */
export const isWarehousePart = (stored: IStoredPart): boolean =>
    stored.part.restaurantId === UBIGO_STORE_ID;

/** The part from a restaurant, or undefined when the delivery has none. */
export const partFrom = (
    delivery: IStoredDelivery,
    restaurantId: RestaurantId,
): IStoredPart | undefined =>
    delivery.parts.find((stored) => stored.part.restaurantId === restaurantId);

/** The planned stop at a restaurant, or undefined when the route has none. */
export const stopAt = (
    plan: IDeliveryPlan,
    restaurantId: RestaurantId,
): IPlannedStop | undefined => plan.stops.find((stop) => stop.restaurantId === restaurantId);

/**
 * Who cancelled a part by a moment, or null: whoever cancelled it on its own, the customer, or
 * the restaurant when sold-out items left it empty (U194); or whoever cancelled the whole
 * delivery before its restaurant declined it.
 */
function cancellationOf(
    stored: IStoredPart,
    timeline: IOrderTimeline,
    now: Instant,
): CancelledBy | null {
    if (stored.cancelledAt !== null && now.isAtOrAfter(stored.cancelledAt)) {
        return stored.cancelledBy ?? CancelledBy.Customer;
    }
    const { cancelledAt, cancelledBy } = timeline;
    if (cancelledAt === null || now.isBefore(cancelledAt)) {
        return null;
    }
    const wasDeclined = stored.declineReason !== null && !stored.answerAt.isAfter(cancelledAt);
    return wasDeclined ? null : cancelledBy;
}

/** A part's status at a moment, as FND-62 names them. */
export function partStatusAt(
    stored: IStoredPart,
    delivery: IStoredDelivery,
    timeline: IOrderTimeline,
    now: Instant,
): PartStatus {
    if (cancellationOf(stored, timeline, now) !== null) {
        return PartStatus.Cancelled;
    }
    if (now.isBefore(stored.answerAt)) {
        return PartStatus.Waiting;
    }
    if (stored.declineReason !== null) {
        return PartStatus.Declined;
    }
    const stop = stopAt(delivery.plan, stored.part.restaurantId);
    const isPickedUp = stop !== undefined && now.isAtOrAfter(stop.pickUpAt);
    return isPickedUp ? PartStatus.PickedUp : PartStatus.Preparing;
}

/** A part's version at a moment. */
export function partVersionAt(
    stored: IStoredPart,
    delivery: IStoredDelivery,
    timeline: IOrderTimeline,
    now: Instant,
): PartVersion {
    const status = partStatusAt(stored, delivery, timeline, now);
    const isAccepted = status === PartStatus.Preparing || status === PartStatus.PickedUp;
    const stop = stopAt(delivery.plan, stored.part.restaurantId);
    const isOnRoute = stop !== undefined && !hasPartDropped(status);
    return PartVersion.create({
        restaurantId: stored.part.restaurantId,
        status,
        preparationTime: isAccepted ? stored.preparationTime : null,
        declineReason: status === PartStatus.Declined ? stored.declineReason : null,
        cancelledBy: cancellationOf(stored, timeline, now),
        readyAt: isOnRoute ? stop.pickUpAt : null,
    });
}

/** The parts still going ahead at a moment: neither declined nor cancelled by then. */
export function partsAheadAt(
    delivery: IStoredDelivery,
    timeline: IOrderTimeline,
    now: Instant,
): readonly IStoredPart[] {
    return delivery.parts.filter((stored) => {
        const status = partStatusAt(stored, delivery, timeline, now);
        return !hasPartDropped(status);
    });
}

/**
 * The price of parts going ahead, as Checkout's bill prices their delivery before membership and
 * promotions: their items, and the fee from the first restaurant or shop, plus 100 ALL for each
 * other, while a Ubigo warehouse part adds nothing; Ubigo's products alone pay the flat fee
 * (FND-58, FND-59, FND-97, U161). Nothing going ahead costs nothing.
 */
export function pricesOfParts(parts: readonly IStoredPart[]): PriceBreakdown {
    const stops = parts.map((stored): IPricedStop => ({
        restaurantId: stored.part.restaurantId,
        isUbigoWarehouse: isWarehousePart(stored),
        foodTotal: stored.part.itemsSubtotal(),
        normalDeliveryFee: stored.deliveryFee,
    }));
    const fee =
        stops.length === 0 ? NO_MONEY : deliveryFeeOf(stops, Fulfilment.Delivery, false).charged();
    const linePrices = parts.flatMap((stored) => {
        const prices = stored.part.lines.map((line) => line.linePrice());
        return prices.toArray();
    });
    return PriceBreakdown.of(linePrices, fee);
}

/**
 * A delivery's parts as the backend gives them at a moment: a Ubigo warehouse part has no
 * version, as it has no status of its own; its products ride with the delivery (U161, U217).
 */
export function deliveryPartsAt(
    delivery: IStoredDelivery,
    timeline: IOrderTimeline,
    now: Instant,
): IDeliveryParts {
    const parts = delivery.parts.map((stored): IPartSnapshot => {
        const version = isWarehousePart(stored)
            ? null
            : partVersionAt(stored, delivery, timeline, now);
        return Object.freeze({ part: stored.part, version });
    });
    const ahead = partsAheadAt(delivery, timeline, now);
    const aheadIds = ahead.map((stored) => stored.part.restaurantId);
    const stopOrder = delivery.plan.stops
        .map((stop) => stop.restaurantId)
        .filter((restaurantId) => aheadIds.includes(restaurantId));
    const status = statusAt(timeline, now);
    const prices = pricesOfParts(ahead);
    return Object.freeze({
        orderId: delivery.orderId,
        parts: Object.freeze(parts),
        stopOrder: Object.freeze(stopOrder),
        prices,
        estimatedDeliveryAt: isActiveStatus(status) ? timeline.deliveredAt : null,
        asOf: now,
    });
}

/**
 * The stops whose ride has begun by a moment, in order: those the driver has collected from or
 * rides to now, which a new plan keeps as they are.
 */
export function stopsUnderWay(plan: IDeliveryPlan, now: Instant): readonly IPlannedStop[] {
    const departures = [plan.driverAssignedAt, ...plan.stops.map((stop) => stop.pickUpAt)];
    return plan.stops.filter((_, index) => {
        const departure = departures[index];
        return departure !== undefined && now.isAtOrAfter(departure);
    });
}

/**
 * A part's stop to time again at a moment: a restaurant that has started preparing keeps its
 * start; one that has not can start as soon as it has accepted.
 */
export function stopToTime(stored: IStoredPart, plan: IDeliveryPlan, now: Instant): IStopToTime {
    const { restaurantId } = stored.part;
    const planned = stopAt(plan, restaurantId);
    const { preparationTime } = stored;
    if (planned !== undefined && now.isAtOrAfter(planned.preparationStartsAt)) {
        const startedAt = planned.preparationStartsAt;
        const readyFrom = startedAt.plus(preparationTime);
        return { restaurantId, readyFrom, preparationTime, startedAt };
    }
    const canStartAt = laterOf(stored.answerAt, now);
    const readyFrom = canStartAt.plus(preparationTime);
    return { restaurantId, readyFrom, preparationTime, startedAt: null };
}

/** Where a delivery's driver sets off for the stops still to plan, and when. */
export interface ISetOff {
    /** Where: the driver's start, or the last stop under way. */
    readonly position: GeoPoint;
    /** When: the driver's assignment, or the pick-up at the last stop under way. */
    readonly at: Instant;
}

/** Where and when the driver sets off for the stops after those under way. */
export function setOffAfter(
    delivery: IStoredDelivery,
    underWay: readonly IPlannedStop[],
): ISetOff {
    const last = underWay.at(-1);
    const lastPart = last === undefined ? undefined : partFrom(delivery, last.restaurantId);
    if (last === undefined || lastPart === undefined) {
        return { position: delivery.driverStart, at: delivery.plan.driverAssignedAt };
    }
    return { position: lastPart.part.position, at: last.pickUpAt };
}

/** A single-restaurant order as a delivery of one part, so it can be added to (FND-60). */
export function deliveryOfOrder(stored: IStoredOrder, driverStart: GeoPoint): IStoredDelivery {
    const { order, timeline } = stored;
    const part = DeliveryPart.create({
        restaurantId: order.restaurantId,
        restaurantName: order.restaurantName,
        position: stored.restaurantPosition,
        lines: List(order.lines),
        addedAt: null,
    });
    const stop: IPlannedStop = {
        restaurantId: order.restaurantId,
        arriveAt: timeline.driverAtRestaurantAt,
        pickUpAt: timeline.pickedUpAt,
        preparationStartsAt: timeline.answerAt,
    };
    const only: IStoredPart = {
        part,
        preparationTime: timeline.preparationTime,
        deliveryFee: order.prices.deliveryFee,
        answerAt: timeline.answerAt,
        declineReason: timeline.declineReason,
        cancelledAt: null,
        cancelledBy: null,
    };
    const plan: IDeliveryPlan = {
        driverAssignedAt: timeline.driverAssignedAt,
        stops: [stop],
        deliveredAt: timeline.deliveredAt,
    };
    return {
        orderId: order.id,
        customerId: order.customerId,
        driverStart,
        parts: [only],
        plan,
        addOnKeys: [],
    };
}
