import type { OrderId } from '../../domain/system/ids/order-id';
import type { GeoPoint } from '../../domain/system/places/geo-point';
import type { Duration } from '../../domain/system/time/duration';

/** How long an order's driver rides: from where they start to the restaurant, then on. */
export interface IRidePlan {
    /** From where the driver starts to the restaurant. */
    readonly toRestaurant: Duration;
    /** From the restaurant to the address. */
    readonly toCustomer: Duration;
}

/**
 * Works out an order's rides when it is placed, so its timeline is fixed at once
 * (docs/design/integrations/fake-backend.md#order-progression). The rides follow the map's
 * streets, which Orders may not use, so the Tracking fake, which may, provides it as
 * `MapRidePlanner`, from the same route it moves the driver along.
 */
export abstract class RidePlanner {
    /** The rides of an order from a restaurant to an address. */
    abstract plan(orderId: OrderId, restaurant: GeoPoint, address: GeoPoint): Promise<IRidePlan>;
}
