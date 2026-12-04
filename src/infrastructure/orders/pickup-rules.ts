import type { IDeliveryPlace } from '../../application-core/restaurants/delivery-place';
import type { Address } from '../../domain/addresses/address';
import type { DeclineReason } from '../../domain/orders/decline-reason';
import type { OrderArrangements } from '../../domain/orders/order-arrangements';
import { OrderStatus } from '../../domain/orders/order-status';
import { PickupFailure } from '../../domain/orders/pickup-failure';
import type { Restaurant } from '../../domain/restaurants/restaurant';
import type { Result } from '../../domain/system/results/result';
import { fail, succeed } from '../../domain/system/results/result';
import type { Duration } from '../../domain/system/time/duration';
import type { Instant } from '../../domain/system/time/instant';
import type { IOrderTimeline } from './order-timeline';
import { ANSWER_DELAY, statusAt } from './order-timeline';

/** What fixes a pickup order's timeline when it is placed. */
export interface IPickupPlan {
    /** When it is placed. */
    readonly placedAt: Instant;
    /** The restaurant's preparation time. */
    readonly preparationTime: Duration;
    /** Why the restaurant will decline it, or null when it will accept. */
    readonly declineReason: DeclineReason | null;
}

/** Why an order's restaurants cannot be picked up from. */
export type PickupRestaurantsFailure =
    typeof PickupFailure.OneRestaurantOnly | typeof PickupFailure.NotOffered;

/**
 * Checks that a pickup order holds one restaurant's items only (FND-74), from a place that offers
 * pickup: Ubigo's products are delivered only (U220). A delivery may hold more, within the
 * combined-delivery rules.
 */
export function checkPickupRestaurants(
    arrangements: OrderArrangements,
    restaurants: readonly Restaurant[],
): Result<OrderArrangements, PickupRestaurantsFailure> {
    if (!arrangements.isPickup()) {
        return succeed(arrangements);
    }
    if (restaurants.length > 1) {
        return fail(PickupFailure.OneRestaurantOnly);
    }
    const isOffered = restaurants.every((restaurant) => restaurant.offersPickup());
    return isOffered ? succeed(arrangements) : fail(PickupFailure.NotOffered);
}

/**
 * The place an order is priced for: the address for a delivery; for pickup, the restaurant
 * itself, so no delivery range applies (FND-74).
 */
export function pricingPlaceOf(
    arrangements: OrderArrangements,
    restaurant: Restaurant,
    address: Address,
): IDeliveryPlace {
    const { position, city } = arrangements.isPickup() ? restaurant : address;
    return Object.freeze({ position, city });
}

/**
 * Fixes a pickup order's timeline (FND-74): the restaurant answers as for any order, then
 * prepares it, and it is ready for pickup when the preparation ends. It has no driver: the
 * driver's times are all the ready time, so the order's expected time is when it is ready. It
 * ends only when the restaurant marks it collected.
 */
export function planPickupTimeline(plan: IPickupPlan): IOrderTimeline {
    const answerAt = plan.placedAt.plus(ANSWER_DELAY);
    const readyAt = answerAt.plus(plan.preparationTime);
    const timeline: IOrderTimeline = {
        placedAt: plan.placedAt,
        answerAt,
        declineReason: plan.declineReason,
        preparationTime: plan.preparationTime,
        driverAssignedAt: readyAt,
        driverAtRestaurantAt: readyAt,
        pickedUpAt: readyAt,
        deliveredAt: readyAt,
        cancelledAt: null,
        cancelledBy: null,
        pickup: Object.freeze({ readyAt, collectedAt: null }),
    };
    return Object.freeze(timeline);
}

/**
 * The restaurant marks a pickup order collected on handover, which ends it (FND-100). Only a
 * pickup order ready for pickup can be.
 */
export function markCollected(
    timeline: IOrderTimeline,
    now: Instant,
): Result<IOrderTimeline, typeof PickupFailure.NotPickup | typeof PickupFailure.NotReady> {
    const { pickup } = timeline;
    if (pickup === null) {
        return fail(PickupFailure.NotPickup);
    }
    const status = statusAt(timeline, now);
    if (status !== OrderStatus.ReadyForPickup) {
        return fail(PickupFailure.NotReady);
    }
    const collected: IOrderTimeline = {
        ...timeline,
        pickup: Object.freeze({ ...pickup, collectedAt: now }),
    };
    const frozen = Object.freeze(collected);
    return succeed(frozen);
}
