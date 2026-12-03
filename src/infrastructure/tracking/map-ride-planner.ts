import type { MapProvider } from '../../application-core/maps/map-provider';
import type { OrderId } from '../../domain/system/ids/order-id';
import type { GeoPoint } from '../../domain/system/places/geo-point';
import type { IRidePlan } from '../orders/ride-planner';
import { RidePlanner } from '../orders/ride-planner';
import { driverRouteOf } from './driver-route';

/**
 * The Orders fake's ride planner on the map: an order's rides take as long as the driver's route
 * along the map's streets, the same route the Tracking fake moves the driver along.
 */
export class MapRidePlanner extends RidePlanner {
    constructor(private readonly maps: MapProvider) {
        super();
    }

    async plan(orderId: OrderId, restaurant: GeoPoint, address: GeoPoint): Promise<IRidePlan> {
        const route = await driverRouteOf(this.maps, orderId, restaurant, address);
        return Object.freeze({
            toRestaurant: route.toRestaurant.rideTime,
            toCustomer: route.toCustomer.rideTime,
        });
    }
}
