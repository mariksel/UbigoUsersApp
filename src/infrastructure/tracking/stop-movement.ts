import { List } from 'immutable';

import type { MapProvider } from '../../application-core/maps/map-provider';
import type { Route } from '../../domain/maps/route';
import { OrderStatus } from '../../domain/orders/order-status';
import { DriverPhase } from '../../domain/tracking/driver-phase';
import type { GeoPoint } from '../../domain/system/places/geo-point';
import type { Instant } from '../../domain/system/time/instant';
import { required } from '../../domain/system/validation/required';
import type { IDeliveryPlan } from '../orders/delivery-plan';
import { partFrom } from '../orders/delivery-rules';
import type { IOrderTimeline } from '../orders/order-timeline';
import { hasDriverAt, statusAt } from '../orders/order-timeline';
import type { IStoredDelivery } from '../orders/stored-delivery';
import type { IDriverAt } from './driver-movement';
import { NO_ROUTE, riddenAlong, riding, standingAt } from './driver-movement';
import { rideAlong } from './driver-route';

/** One stretch of a delivery's route in time: a ride to a point, or a wait at a stop. */
interface IStretch {
    /** The ride along it, by its index among the rides; or the stop waited at. */
    readonly ride: number;
    /** Whether the driver rides it, rather than waits at its end. */
    readonly isRiding: boolean;
    /** When it starts. */
    readonly from: Instant;
    /** When it ends. */
    readonly to: Instant;
}

/**
 * The rides of a delivery's route along the map's streets: from where the driver sets off to
 * each stop in turn, then to the address, as the route was planned
 * (docs/design/integrations/fake-backend.md#combined-deliveries).
 */
export async function stopRidesOf(
    maps: MapProvider,
    delivery: IStoredDelivery,
    address: GeoPoint,
): Promise<readonly Route[]> {
    const stops = delivery.plan.stops.map((stop) => {
        const part = partFrom(delivery, stop.restaurantId);
        return required(part, "a planned stop's part").part.position;
    });
    const points = [delivery.driverStart, ...stops, address];
    const rides = points.slice(1).map((to, index) => {
        const from = points[index] ?? delivery.driverStart;
        return rideAlong(maps, from, to);
    });
    return Promise.all(rides);
}

/** The stretches of a planned route in time, from the driver's assignment to the delivery. */
function stretchesOf(plan: IDeliveryPlan): readonly IStretch[] {
    const leaving = [plan.driverAssignedAt, ...plan.stops.map((stop) => stop.pickUpAt)];
    const atStops = plan.stops.flatMap((stop, index): readonly IStretch[] => {
        const from = leaving[index] ?? plan.driverAssignedAt;
        return [
            { ride: index, isRiding: true, from, to: stop.arriveAt },
            { ride: index, isRiding: false, from: stop.arriveAt, to: stop.pickUpAt },
        ];
    });
    const lastLeft = leaving.at(-1) ?? plan.driverAssignedAt;
    const toAddress: IStretch = {
        ride: plan.stops.length,
        isRiding: true,
        from: lastLeft,
        to: plan.deliveredAt,
    };
    return [...atStops, toAddress];
}

/** The streets of the rides after one, as one way: each ride's first point is the last's end. */
function streetsAfter(rides: readonly Route[], ride: number): List<GeoPoint> {
    const later = rides.slice(ride + 1);
    return later.reduce((streets, route) => {
        const onwards = route.points.skip(1);
        return streets.isEmpty() ? route.points : streets.concat(onwards);
    }, NO_ROUTE);
}

/** The driver on a stretch of the route at a moment. */
function onStretch(stretch: IStretch, rides: readonly Route[], now: Instant): IDriverAt {
    const route = required(rides[stretch.ride], 'a ride of the route');
    const isLast = stretch.ride === rides.length - 1;
    const after = streetsAfter(rides, stretch.ride);
    const stopPlace = route.end();
    if (!stretch.isRiding) {
        const ahead = after.isEmpty() ? List([stopPlace]) : after;
        return standingAt(DriverPhase.AtRestaurant, stopPlace, ahead);
    }
    const split = riddenAlong(route, stretch.from, stretch.to, now);
    const then = after.isEmpty() ? NO_ROUTE : after;
    const phase = isLast ? DriverPhase.ToCustomer : DriverPhase.ToRestaurant;
    return riding(phase, split, then);
}

/**
 * Where a delivery's driver is at a moment, from its order's timeline and its route through
 * several stops (FND-56, FND-62): riding to each stop in turn at the scooter's speed, waiting at
 * one until its food is ready, then riding to the address. No driver is shown before one is
 * assigned, nor once the delivery is declined or cancelled.
 */
export function driverAlongStops(
    timeline: IOrderTimeline,
    plan: IDeliveryPlan,
    rides: readonly Route[],
    now: Instant,
): IDriverAt {
    const status = statusAt(timeline, now);
    if (status === OrderStatus.Declined || status === OrderStatus.Cancelled) {
        return standingAt(DriverPhase.Off, null);
    }
    if (!hasDriverAt(timeline, now)) {
        return standingAt(DriverPhase.NotAssigned, null);
    }
    const stretch = stretchesOf(plan).find((each) => now.isBefore(each.to));
    if (stretch === undefined) {
        const address = rides.at(-1)?.end() ?? null;
        return standingAt(DriverPhase.Arrived, address);
    }
    return onStretch(stretch, rides, now);
}
