import { Duration } from '../../domain/system/time/duration';

/**
 * How long the driver rides between two points of a route, by their indexes: 0 where the driver
 * sets off, 1 to n the stops still to visit, and n + 1 the address.
 */
export type RideTimes = (from: number, to: number) => Duration;

/** Every order of the indexes given, the first index's orders first. */
function permutationsOf(indexes: readonly number[]): readonly (readonly number[])[] {
    if (indexes.length <= 1) {
        return [indexes];
    }
    return indexes.flatMap((first) => {
        const rest = indexes.filter((index) => index !== first);
        const orders = permutationsOf(rest);
        return orders.map((order) => [first, ...order]);
    });
}

/** How long a ride through the stops in this order takes, from setting off to the address. */
function rideTimeOf(order: readonly number[], addressIndex: number, rides: RideTimes): Duration {
    const path = [0, ...order, addressIndex];
    return path.slice(1).reduce((total, to, index) => {
        const from = path[index] ?? 0;
        const ride = rides(from, to);
        return total.plus(ride);
    }, Duration.none);
}

/**
 * The order to visit stops in that makes the route shortest, from where the driver sets off to
 * the address (FND-100, answering U159): the stops' indexes, 1 to `stopCount`. Of routes equally
 * short, the one closest to the order given is kept, so the plan is the same every time.
 */
export function shortestVisitOrder(stopCount: number, rides: RideTimes): readonly number[] {
    const stops = Array.from({ length: stopCount }, (_, index) => index + 1);
    const orders = permutationsOf(stops);
    const addressIndex = stopCount + 1;
    const timed = orders.map((order) => ({
        order,
        rideTime: rideTimeOf(order, addressIndex, rides),
    }));
    const shortest = timed.reduce((best, candidate) =>
        candidate.rideTime.isShorterThan(best.rideTime) ? candidate : best,
    );
    return shortest.order;
}
