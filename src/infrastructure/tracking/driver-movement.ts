import { List } from 'immutable';

import type { OrderNumber } from '../../domain/orders/numbers';
import { OrderStatus } from '../../domain/orders/order-status';
import { Driver } from '../../domain/tracking/driver';
import { DriverPhase } from '../../domain/tracking/driver-phase';
import { Vehicle } from '../../domain/tracking/vehicle';
import type { GeoPoint } from '../../domain/system/places/geo-point';
import type { Instant } from '../../domain/system/time/instant';
import { required } from '../../domain/system/validation/required';
import type { IOrderTimeline } from '../orders/order-timeline';
import { hasDriverAt, statusAt } from '../orders/order-timeline';
import type { IRouteSplit, Route } from '../../domain/maps/route';
import type { IDriverRoute } from './driver-route';

/** The fictional first names drivers are given, picked by the order's number. */
export const DRIVER_FIRST_NAMES: readonly string[] = Object.freeze([
    'Arben',
    'Besnik',
    'Elira',
    'Gentian',
    'Ilir',
    'Klea',
    'Orjon',
    'Valbona',
]);

/** Where an order's driver is at a moment, in which part of the ride, and the way ahead. */
export interface IDriverAt {
    /** Which part of the ride the driver is in. */
    readonly phase: DriverPhase;
    /** Where the driver is, or null when no driver is shown. */
    readonly position: GeoPoint | null;
    /** The streets still to ride, from the driver to the address; empty when none is shown. */
    readonly routeAhead: List<GeoPoint>;
}

/** The driver of an order, a scooter rider named by the order's number. */
export function driverFor(orderNumber: OrderNumber): Driver {
    const index = (orderNumber - 1) % DRIVER_FIRST_NAMES.length;
    const firstName = required(DRIVER_FIRST_NAMES[index], "a driver's first name");
    return Driver.create({ firstName, vehicle: Vehicle.Scooter });
}

/**
 * How far along a ride planned from one moment to another the driver is: as far as the time
 * passed, so a ride moved by an advance still runs from its start to its end.
 */
export function riddenAlong(route: Route, from: Instant, to: Instant, now: Instant): IRouteSplit {
    const total = to.since(from).milliseconds;
    const done = now.since(from).milliseconds;
    const fraction = total === 0 ? 1 : Math.min(1, done / total);
    const ridden = route.rideTime.times(fraction);
    const distance = route.distanceAfter(ridden);
    return route.split(distance);
}

/** No streets ahead. */
export const NO_ROUTE = List<GeoPoint>();

/** The driver in a phase at a position, or none shown, with the streets still to ride. */
export function standingAt(
    phase: DriverPhase,
    position: GeoPoint | null,
    routeAhead = NO_ROUTE,
): IDriverAt {
    return Object.freeze({ phase, position, routeAhead });
}

/**
 * The driver part of the way along a ride, with the streets ahead: the rest of the ride, then
 * the rides after it, whose first position is where this one ends.
 */
export function riding(phase: DriverPhase, split: IRouteSplit, then: List<GeoPoint>): IDriverAt {
    const first = split.remaining.first();
    const position = required(first, "the driver's position");
    const onward = then.skip(1);
    const ahead = split.remaining.concat(onward);
    return standingAt(phase, position, ahead);
}

/**
 * Where the driver is at a moment, worked out from the order's timeline and route: riding to the
 * restaurant at the scooter's speed, waiting there if early, then riding to the address. No
 * driver is shown before one is assigned, nor once the order is declined or cancelled.
 */
export function driverAt(timeline: IOrderTimeline, route: IDriverRoute, now: Instant): IDriverAt {
    const status = statusAt(timeline, now);
    if (status === OrderStatus.Declined || status === OrderStatus.Cancelled) {
        return standingAt(DriverPhase.Off, null);
    }
    if (!hasDriverAt(timeline, now)) {
        return standingAt(DriverPhase.NotAssigned, null);
    }
    const { toRestaurant, toCustomer } = route;
    if (now.isBefore(timeline.driverAtRestaurantAt)) {
        const { driverAssignedAt, driverAtRestaurantAt } = timeline;
        const split = riddenAlong(toRestaurant, driverAssignedAt, driverAtRestaurantAt, now);
        return riding(DriverPhase.ToRestaurant, split, toCustomer.points);
    }
    if (now.isBefore(timeline.pickedUpAt)) {
        const restaurant = toRestaurant.end();
        return standingAt(DriverPhase.AtRestaurant, restaurant, toCustomer.points);
    }
    if (now.isBefore(timeline.deliveredAt)) {
        const split = riddenAlong(toCustomer, timeline.pickedUpAt, timeline.deliveredAt, now);
        return riding(DriverPhase.ToCustomer, split, NO_ROUTE);
    }
    const address = toCustomer.end();
    return standingAt(DriverPhase.Arrived, address);
}
