import type { RestaurantId } from '../../system/ids/restaurant-id';
import type { GeoPoint } from '../../system/places/geo-point';
import type { Metres } from '../../system/places/numbers';
import { toMetres } from '../../system/places/numbers';
import type { Result } from '../../system/results/result';
import { fail, succeed } from '../../system/results/result';
import { PartFailure } from './part-failure';
import { StopKind } from './stop-kind';

/** The most restaurants or shops one delivery combines (FND-57). */
export const MAX_RESTAURANTS_PER_DELIVERY = 3;

const MAX_DISTANCE_METRES = 2000;

/** How far, in a straight line, a combined restaurant may lie from the first one (FND-57). */
export const MAX_RESTAURANT_DISTANCE: Metres = toMetres(MAX_DISTANCE_METRES);

/** A stop a delivery would collect from: what it is, and where. */
export interface IStopPlace {
    /** The restaurant, shop or Ubigo store the stop collects from. */
    readonly restaurantId: RestaurantId;
    /** Whether it counts toward the three and the 2 km rule: warehouses do not (FND-97). */
    readonly kind: StopKind;
    /** Where it is. */
    readonly position: GeoPoint;
}

/** Why a delivery's stops cannot go together. */
export type DeliveryLimitFailure =
    | typeof PartFailure.TooManyRestaurants
    | typeof PartFailure.RestaurantTooFar
    | typeof PartFailure.RestaurantRepeated;

function hasRepeats(stops: readonly IStopPlace[]): boolean {
    const restaurantIds = stops.map((stop) => stop.restaurantId);
    const distinct = new Set(restaurantIds);
    return distinct.size !== stops.length;
}

/**
 * Whether stops can make one delivery (FND-57, FND-97): no restaurant twice, at most three
 * restaurants or shops, each within 2 km in a straight line of the first. The first is the
 * cart's first restaurant when placing, or the placed order's restaurant when adding on, so the
 * caller gives it. Warehouse stops count toward neither limit.
 */
export function checkDeliveryStops(
    first: GeoPoint,
    stops: readonly IStopPlace[],
): Result<true, DeliveryLimitFailure> {
    if (hasRepeats(stops)) {
        return fail(PartFailure.RestaurantRepeated);
    }
    const restaurants = stops.filter((stop) => stop.kind === StopKind.Restaurant);
    if (restaurants.length > MAX_RESTAURANTS_PER_DELIVERY) {
        return fail(PartFailure.TooManyRestaurants);
    }
    const isTooFar = restaurants.some(
        (stop) => first.straightLineMetresTo(stop.position) > MAX_RESTAURANT_DISTANCE,
    );
    return isTooFar ? fail(PartFailure.RestaurantTooFar) : succeed(true);
}
