import type { List } from 'immutable';

import type { FieldsOf } from '../../system/classes/fields-of';
import type { RestaurantId } from '../../system/ids/restaurant-id';
import type { Duration } from '../../system/time/duration';
import type { OrderLine } from '../order-line';
import type { PriceParts } from './price-parts';
import type { ITipOption } from './tip-choice';

/**
 * What the backend would charge for an order now, with every price part, before it is placed
 * (REQ-CHK-3): the items at current prices, the price parts, the quick tip choices for this
 * order, and the delivery time, which checkout shows and confirms.
 */
export class CheckoutQuote {
    /** A quote from its fields, which must have lines that make its food total, and a range. */
    static create(fields: FieldsOf<CheckoutQuote>): CheckoutQuote {
        const { lines, priceParts } = fields;
        const foodTotal = lines.reduce((sum, line) => sum + line.linePrice(), 0);
        const isValid =
            !lines.isEmpty() &&
            foodTotal === priceParts.foodTotal &&
            !fields.earliestDelivery.isLongerThan(fields.latestDelivery);
        if (!isValid) {
            throw new RangeError('A quote needs lines that make its food total, and a range.');
        }
        return new CheckoutQuote(
            fields.restaurantId,
            fields.restaurantName,
            lines,
            priceParts,
            fields.tipOptions,
            fields.earliestDelivery,
            fields.latestDelivery,
        );
    }

    declare private readonly brand: never;

    private constructor(
        /** The restaurant. */
        readonly restaurantId: RestaurantId,
        /** The restaurant's name. */
        readonly restaurantName: string,
        /** The items, with their options and quantities, at current prices. */
        readonly lines: List<OrderLine>,
        /** Every part of the price, with what is left to pay by card or in cash. */
        readonly priceParts: PriceParts,
        /** What the quick tip choices come to for this order; none for pickup (FND-100). */
        readonly tipOptions: List<ITipOption>,
        /** The soonest it would arrive, counted from acceptance (REQ-CHK-7). */
        readonly earliestDelivery: Duration,
        /** The latest it should arrive, counted from acceptance. */
        readonly latestDelivery: Duration,
    ) {
        Object.freeze(this);
    }
}
