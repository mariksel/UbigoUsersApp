import type { List } from 'immutable';

import type { FieldsOf } from '../system/classes/fields-of';
import type { RestaurantId } from '../system/ids/restaurant-id';
import type { Duration } from '../system/time/duration';
import type { OrderLine } from './order-line';
import type { PriceBreakdown } from './price-breakdown';

/**
 * What the backend would charge for an order now, before it is placed: the items at current
 * prices, the delivery fee and the total, which checkout shows and confirms
 * (docs/design/modules/orders.md).
 */
export class OrderQuote {
    /** A quote from its fields, which must have lines whose prices make its subtotal. */
    static create(fields: FieldsOf<OrderQuote>): OrderQuote {
        const { lines, prices } = fields;
        const subtotal = lines.reduce((sum, line) => sum + line.linePrice(), 0);
        const isValid =
            !lines.isEmpty() &&
            subtotal === prices.itemsSubtotal &&
            !fields.earliestDelivery.isLongerThan(fields.latestDelivery);
        if (!isValid) {
            throw new RangeError('A quote needs lines that make its prices, and a time range.');
        }
        return new OrderQuote(
            fields.restaurantId,
            fields.restaurantName,
            lines,
            prices,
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
        /** The items subtotal, the delivery fee, and the total to pay in cash. */
        readonly prices: PriceBreakdown,
        /** The soonest it would arrive, counted from acceptance, such as 25 min (REQ-CHK-7). */
        readonly earliestDelivery: Duration,
        /** The latest it should arrive, counted from acceptance, such as 35 min. */
        readonly latestDelivery: Duration,
    ) {
        Object.freeze(this);
    }
}
