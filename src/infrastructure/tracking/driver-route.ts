import { List } from 'immutable';

import type { MapProvider } from '../../application-core/maps/map-provider';
import { Route } from '../../domain/maps/route';
import type { OrderId } from '../../domain/system/ids/order-id';
import { GeoPoint } from '../../domain/system/places/geo-point';
import type { Metres } from '../../domain/system/places/numbers';
import { EARTH_RADIUS_METRES, radians } from '../../domain/system/places/sphere';
import { Duration } from '../../domain/system/time/duration';

/** The scooter's speed along the streets (docs/design/integrations/fake-backend.md). */
export const DRIVER_SPEED_KILOMETRES_PER_HOUR = 25;
/** The nearest a driver starts to the restaurant. */
export const DRIVER_START_MIN_METRES = 1000;
/** How much further than the nearest a driver may start. */
export const DRIVER_START_SPREAD_METRES = 1000;

const METRES_PER_KILOMETRE = 1000;
const MS_PER_HOUR = 3_600_000;
const DEGREES_PER_HALF_TURN = 180;
const FULL_TURN_RADIANS = 2 * Math.PI;
/** FNV-1a's 32-bit offset basis and prime, for a fixed hash of an order's ID. */
const FNV_OFFSET = 0x81_1c_9d_c5;
const FNV_PRIME = 0x01_00_01_93;
const UINT32_RANGE = 0x1_00_00_00_00;
const BEARING_SALT = '#bearing';

/** The driver's two rides for an order, along the streets: to the restaurant, then on. */
export interface IDriverRoute {
    /** From where the driver starts to the restaurant. */
    readonly toRestaurant: Route;
    /** From the restaurant to the address. */
    readonly toCustomer: Route;
}

/** How long a ride of a length takes on the scooter, to the nearest millisecond. */
export function rideTimeFor(length: Metres): Duration {
    const metresPerMs = (DRIVER_SPEED_KILOMETRES_PER_HOUR * METRES_PER_KILOMETRE) / MS_PER_HOUR;
    const milliseconds = Math.round(length / metresPerMs);
    return Duration.ofMilliseconds(milliseconds);
}

/** A position moved some metres north and east, over short distances such as a city's. */
export function offsetBy(point: GeoPoint, metresNorth: number, metresEast: number): GeoPoint {
    const toDegrees = DEGREES_PER_HALF_TURN / Math.PI;
    const latitude = point.latitude + (metresNorth / EARTH_RADIUS_METRES) * toDegrees;
    const latitudeRadians = radians(point.latitude);
    const parallelRadius = EARTH_RADIUS_METRES * Math.cos(latitudeRadians);
    const longitude = point.longitude + (metresEast / parallelRadius) * toDegrees;
    return GeoPoint.at(latitude, longitude);
}

/** A fixed fraction from 0 up to 1 for text, the same every time: FNV-1a over its characters. */
function fractionOf(text: string): number {
    let hash = FNV_OFFSET;
    for (let index = 0; index < text.length; index += 1) {
        const code = text.charCodeAt(index);
        hash = Math.imul(hash ^ code, FNV_PRIME) >>> 0;
    }
    return hash / UINT32_RANGE;
}

/**
 * Where an order's driver starts: 1 to 2 km from the restaurant in a direction, both worked out
 * from the order's ID, so every reading of the order agrees.
 */
export function driverStartOf(orderId: OrderId, restaurant: GeoPoint): GeoPoint {
    const distance = DRIVER_START_MIN_METRES + DRIVER_START_SPREAD_METRES * fractionOf(orderId);
    const bearing = FULL_TURN_RADIANS * fractionOf(`${orderId}${BEARING_SALT}`);
    const north = distance * Math.cos(bearing);
    const east = distance * Math.sin(bearing);
    return offsetBy(restaurant, north, east);
}

/** A straight ride from one position to another, for when the map has no route between them. */
export function straightRoute(from: GeoPoint, to: GeoPoint): Route {
    const points = List.of(from, to);
    const length = from.straightLineMetresTo(to);
    const rideTime = rideTimeFor(length);
    return Route.create({ points, rideTime });
}

/**
 * The ride from one position to another along the map's streets, or straight when the map has
 * no route between them.
 */
export async function rideAlong(maps: MapProvider, from: GeoPoint, to: GeoPoint): Promise<Route> {
    const route = await maps.route(from, to);
    return route.isOk ? route.value : straightRoute(from, to);
}

/**
 * The driver's route for an order along the map's streets: from the driver's start to the
 * restaurant, then to the address. The same order always gets the same route, so the Orders fake's
 * timeline and the Tracking fake's positions agree.
 */
export async function driverRouteOf(
    maps: MapProvider,
    orderId: OrderId,
    restaurant: GeoPoint,
    address: GeoPoint,
): Promise<IDriverRoute> {
    const start = driverStartOf(orderId, restaurant);
    const toRestaurant = await rideAlong(maps, start, restaurant);
    const toCustomer = await rideAlong(maps, restaurant, address);
    return Object.freeze({ toRestaurant, toCustomer });
}
