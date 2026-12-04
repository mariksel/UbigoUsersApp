import type { List } from 'immutable';

import type { FieldsOf } from '../../system/classes/fields-of';
import type { RestaurantId } from '../../system/ids/restaurant-id';
import { sumMoney } from '../../system/money/money';
import type { Money } from '../../system/money/numbers';
import type { GeoPoint } from '../../system/places/geo-point';
import type { Instant } from '../../system/time/instant';
import type { OrderLine } from '../order-line';

/**
 * One restaurant's part of a delivery, which does not change: the restaurant or shop, where the
 * driver collects it, and its items at the prices charged (FND-55, FND-86). Its status is in its
 * {@link PartVersion}.
 */
export class DeliveryPart {
    /** A part from its fields, which must have a restaurant name and at least one line. */
    static create(fields: FieldsOf<DeliveryPart>): DeliveryPart {
        const { restaurantId, restaurantName, lines } = fields;
        if (restaurantName.trim() === '' || lines.isEmpty()) {
            throw new RangeError(`The part from ${restaurantId} needs a name and lines.`);
        }
        return new DeliveryPart(
            restaurantId,
            restaurantName,
            fields.position,
            lines,
            fields.addedAt,
        );
    }

    declare private readonly brand: never;

    private constructor(
        /** The restaurant or shop it is from. */
        readonly restaurantId: RestaurantId,
        /** Its name when the part was ordered. */
        readonly restaurantName: string,
        /** Where the driver collects it. */
        readonly position: GeoPoint,
        /** Its items, with their options and quantities, at the prices charged. */
        readonly lines: List<OrderLine>,
        /** When it was added after placing (FND-60), or null when it was placed with the order. */
        readonly addedAt: Instant | null,
    ) {
        Object.freeze(this);
    }

    /** Its items' prices together. */
    itemsSubtotal(): Money {
        const prices = this.lines.map((line) => line.linePrice());
        return sumMoney(prices);
    }

    /** Whether it was added after the delivery was placed. */
    wasAddedOn(): boolean {
        return this.addedAt !== null;
    }
}
