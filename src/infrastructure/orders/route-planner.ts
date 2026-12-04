import type { OrderId } from '../../domain/system/ids/order-id';
import type { GeoPoint } from '../../domain/system/places/geo-point';
import type { Duration } from '../../domain/system/time/duration';

/**
 * Works out the rides of a delivery's route through several stops, so its timeline is fixed when
 * it is placed or changed (docs/design/integrations/fake-backend.md#combined-deliveries). The
 * rides follow the map's streets, which Orders may not use, so the Tracking fake, which may,
 * provides it as `MapRoutePlanner`, from the same routes it moves the driver along.
 */
export abstract class RoutePlanner {
    /** Where the driver of an order sets off from, near its first restaurant. */
    abstract driverStart(orderId: OrderId, firstRestaurant: GeoPoint): GeoPoint;

    /** How long the driver rides from one position to another. */
    abstract rideTime(from: GeoPoint, to: GeoPoint): Promise<Duration>;
}
