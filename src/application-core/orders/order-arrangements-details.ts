import type { List } from 'immutable';

import type { IdCheck } from '../../domain/orders/id-check';
import type { OrderArrangements } from '../../domain/orders/order-arrangements';
import type { OrderLine } from '../../domain/orders/order-line';
import type { City } from '../../domain/system/albania/city';
import type { GeoPoint } from '../../domain/system/places/geo-point';
import type { Instant } from '../../domain/system/time/instant';

/** Where and when a pickup order is collected (FND-74). */
export interface IPickupDetails {
    /** The restaurant's name. */
    readonly restaurantName: string;
    /** The restaurant's neighbourhood, as discovery shows it. */
    readonly neighbourhood: string;
    /** The restaurant's city. */
    readonly city: City;
    /** Where the restaurant is on the map. */
    readonly position: GeoPoint;
    /** When the order is ready for pickup, as planned now. */
    readonly readyAt: Instant;
}

/** How and when one of the customer's orders arrives, as the backend gives it now. */
export interface IOrderArrangementsDetails {
    /** What the customer chose at checkout. */
    readonly arrangements: OrderArrangements;
    /** Where and when a pickup order is collected; null for a delivery. */
    readonly pickup: IPickupDetails | null;
    /** Where the driver's ID check for 18+ items is (FND-87). */
    readonly idCheck: IdCheck;
    /**
     * The 18+ lines taken off the order because the ID check failed at handover: refunded on a
     * card order, not collected on a cash order (FND-100). Empty otherwise.
     */
    readonly withheldLines: List<OrderLine>;
}
