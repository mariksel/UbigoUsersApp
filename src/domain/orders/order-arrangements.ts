import type { FieldsOf } from '../system/classes/fields-of';
import { Fulfilment } from './pricing/fulfilment';
import type { TimeSlot } from './time-slot';

/**
 * What the customer chose at checkout about how and when an order arrives: delivery or pickup
 * (FND-74), as soon as possible or in a slot later the same day (FND-73), whether the driver
 * leaves it at the door (FND-89), and the customer's confirmation of being 18 or over (FND-87).
 * Whether the choices are allowed is the backend's to check when the order is placed.
 */
export class OrderArrangements {
    /** Delivered as soon as possible, handed over, with no confirmation of age. */
    static readonly standard: OrderArrangements = new OrderArrangements(
        Fulfilment.Delivery,
        null,
        false,
        false,
    );

    /** Arrangements from their fields. */
    static create(fields: FieldsOf<OrderArrangements>): OrderArrangements {
        return new OrderArrangements(
            fields.fulfilment,
            fields.slot,
            fields.isLeftAtDoor,
            fields.isAgeConfirmed,
        );
    }

    declare private readonly brand: never;

    private constructor(
        /** Delivered by a driver, or collected at the restaurant. */
        readonly fulfilment: Fulfilment,
        /** The slot it is scheduled for; null for as soon as possible. */
        readonly slot: TimeSlot | null,
        /** Whether the driver leaves it at the door rather than handing it over. */
        readonly isLeftAtDoor: boolean,
        /** Whether the customer confirmed being 18 or over, for 18+ items. */
        readonly isAgeConfirmed: boolean,
    ) {
        Object.freeze(this);
    }

    /** Whether the customer collects it at the restaurant. */
    isPickup(): boolean {
        return this.fulfilment === Fulfilment.Pickup;
    }

    /** Whether it is scheduled for a slot rather than as soon as possible. */
    isScheduled(): boolean {
        return this.slot !== null;
    }
}
