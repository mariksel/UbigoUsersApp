import type { PartStatus } from '../orders/parts/part-status';
import type { FieldsOf } from '../system/classes/fields-of';
import type { RestaurantId } from '../system/ids/restaurant-id';
import type { GeoPoint } from '../system/places/geo-point';
import type { Instant } from '../system/time/instant';

/**
 * One restaurant's stop on a tracked delivery: where the driver collects its part, the part's
 * own status, and when it is planned to be ready (FND-62). An order from one restaurant has one.
 */
export class TrackedStop {
    /** A stop from its fields, which must have a restaurant name. */
    static create(fields: FieldsOf<TrackedStop>): TrackedStop {
        if (fields.restaurantName.trim() === '') {
            throw new RangeError(`The stop at ${fields.restaurantId} needs a name.`);
        }
        return new TrackedStop(
            fields.restaurantId,
            fields.restaurantName,
            fields.position,
            fields.status,
            fields.readyAt,
        );
    }

    declare private readonly brand: never;

    private constructor(
        /** The restaurant or shop. */
        readonly restaurantId: RestaurantId,
        /** Its name, as the order has it. */
        readonly restaurantName: string,
        /** Where it is. */
        readonly position: GeoPoint,
        /**
         * Its part's status: waiting, preparing, picked up, declined or cancelled; null for a
         * Ubigo warehouse stop, which has no status of its own (U161, U217).
         */
        readonly status: PartStatus | null,
        /** When its part is planned to be ready, as the driver collects it; null once dropped. */
        readonly readyAt: Instant | null,
    ) {
        Object.freeze(this);
    }
}
