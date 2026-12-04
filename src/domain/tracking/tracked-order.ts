import type { List } from 'immutable';

import type { OrderStatus } from '../orders/order-status';
import type { FieldsOf } from '../system/classes/fields-of';
import type { OrderId } from '../system/ids/order-id';
import type { GeoPoint } from '../system/places/geo-point';
import type { Instant } from '../system/time/instant';
import type { Driver } from './driver';
import type { DriverPhase } from './driver-phase';
import type { TrackedStop } from './tracked-stop';

/**
 * The live view of an order at a moment: its status, the driver and where they are, the route
 * through each restaurant's stop, each part's status, and the one estimated arrival
 * (docs/design/modules/tracking.md, FND-62). The driver is shown from when one
 * is assigned; before that the map shows the restaurant and the address.
 */
export class TrackedOrder {
    /** A tracked order. A driver with no position, or a position with no driver, is a bug. */
    static create(fields: FieldsOf<TrackedOrder>): TrackedOrder {
        if ((fields.driver === null) !== (fields.driverPosition === null)) {
            throw new RangeError('A tracked driver and their position come together.');
        }
        return new TrackedOrder(
            fields.orderId,
            fields.status,
            fields.driver,
            fields.driverPhase,
            fields.driverPosition,
            fields.restaurantPosition,
            fields.deliveryPosition,
            fields.routeAhead,
            fields.stops,
            fields.estimatedArrivalAt,
            fields.asOf,
        );
    }

    declare private readonly brand: never;

    private constructor(
        /** The order tracked. */
        readonly orderId: OrderId,
        /** Its status at that moment. */
        readonly status: OrderStatus,
        /** Its driver, or null before one is assigned and after the order ends. */
        readonly driver: Driver | null,
        /** Where the driver is in the ride. */
        readonly driverPhase: DriverPhase,
        /** Where the driver is, or null when no driver is shown. */
        readonly driverPosition: GeoPoint | null,
        /** Where the order's first restaurant is: the cart's first. */
        readonly restaurantPosition: GeoPoint,
        /** Where the order is delivered. */
        readonly deliveryPosition: GeoPoint,
        /**
         * The streets the driver still rides, from where they are, through the restaurant if
         * not yet there, to the address; empty when no driver is shown.
         */
        readonly routeAhead: List<GeoPoint>,
        /**
         * Each restaurant's stop with its part's status (FND-62): those still on the route in the
         * order the driver visits them, then those dropped, in the order placed.
         */
        readonly stops: List<TrackedStop>,
        /** When the order should arrive, shown as a time of day; null once it has ended. */
        readonly estimatedArrivalAt: Instant | null,
        /** The moment this view is of. */
        readonly asOf: Instant,
    ) {
        Object.freeze(this);
    }

    /** Whether the map shows the driver. */
    hasDriver(): boolean {
        return this.driver !== null;
    }
}
