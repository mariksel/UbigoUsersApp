import type { MapProvider } from '../../application-core/maps/map-provider';
import type { OrderId } from '../../domain/system/ids/order-id';
import type { GeoPoint } from '../../domain/system/places/geo-point';
import type { Duration } from '../../domain/system/time/duration';
import { RoutePlanner } from '../orders/route-planner';
import { driverStartOf, rideAlong } from './driver-route';

/**
 * The Orders fake's route planner on the map: a delivery's driver sets off where a single
 * order's would, near its first restaurant, and each ride takes as long as the route along the
 * map's streets that the Tracking fake moves the driver along.
 */
export class MapRoutePlanner extends RoutePlanner {
    constructor(private readonly maps: MapProvider) {
        super();
    }

    driverStart(orderId: OrderId, firstRestaurant: GeoPoint): GeoPoint {
        return driverStartOf(orderId, firstRestaurant);
    }

    async rideTime(from: GeoPoint, to: GeoPoint): Promise<Duration> {
        const route = await rideAlong(this.maps, from, to);
        return route.rideTime;
    }
}
