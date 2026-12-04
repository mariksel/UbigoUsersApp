import type { IDeliveryPlace } from '../../application-core/restaurants/delivery-place';
import type { Warehouse } from '../../domain/restaurants/warehouse';
import type { GeoPoint } from '../../domain/system/places/geo-point';
import type { Metres } from '../../domain/system/places/numbers';
import { toMetres } from '../../domain/system/places/numbers';
import { required } from '../../domain/system/validation/required';
import { DELIVERY_RANGE_METRES } from './delivery-rules';

/**
 * The fake backend's rules for which of Ubigo's warehouses serves an order (FND-97, U204). They
 * are the backend's rules, so they stay in the fake and go away with it.
 */

/**
 * Whether a warehouse delivers to a place: in the same city and within 7 km in a straight line,
 * the same range as restaurants (U204).
 */
export const isInRange = (warehouse: Warehouse, place: IDeliveryPlace): boolean =>
    warehouse.city === place.city &&
    warehouse.position.straightLineMetresTo(place.position) <= DELIVERY_RANGE_METRES;

/** How much longer, in a straight line, a ride from one point to another is through a third. */
function detourThrough(from: GeoPoint, through: GeoPoint, to: GeoPoint): number {
    const direct = from.straightLineMetresTo(to);
    const there = from.straightLineMetresTo(through);
    const onwards = through.straightLineMetresTo(to);
    return there + onwards - direct;
}

/**
 * How far a warehouse lies from the driver's route through some points, the last the address:
 * the least extra straight-line distance a stop at it adds, before the first point or between
 * two of them. A route of the address alone, an order of Ubigo products only, is the distance to
 * the address (FND-97, U204).
 */
export function detourMetres(warehouse: Warehouse, route: readonly GeoPoint[]): Metres {
    const { position } = warehouse;
    const [first] = route;
    if (first === undefined) {
        throw new RangeError('A route needs the address at least.');
    }
    const before = position.straightLineMetresTo(first);
    const between = route.slice(1).map((to, index) => {
        const from = required(route[index], 'a point of the route');
        return detourThrough(from, position, to);
    });
    const least = Math.min(before, ...between);
    const metres = Math.max(0, least);
    return toMetres(metres);
}

/**
 * Of some warehouses, the one nearest the driver's route through some points (FND-97); of
 * equally near ones, the first given. `undefined` when none is given.
 */
export function nearestToRoute(
    warehouses: readonly Warehouse[],
    route: readonly GeoPoint[],
): Warehouse | undefined {
    const measured = warehouses.map((warehouse) => ({
        warehouse,
        detour: detourMetres(warehouse, route),
    }));
    const nearest = measured.reduce<(typeof measured)[number] | undefined>(
        (best, each) => (best === undefined || each.detour < best.detour ? each : best),
        undefined,
    );
    return nearest?.warehouse;
}
