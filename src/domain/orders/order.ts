import type { List } from 'immutable';

import type { CustomerId } from '../account/customer-id';
import type { Address } from '../addresses/address';
import type { FieldsOf } from '../system/classes/fields-of';
import type { OrderId } from '../system/ids/order-id';
import type { RestaurantId } from '../system/ids/restaurant-id';
import type { Money } from '../system/money/numbers';
import type { Instant } from '../system/time/instant';
import type { OrderNumber } from './numbers';
import type { OrderLine } from './order-line';
import type { PriceBreakdown } from './price-breakdown';

/**
 * What a customer placed, which does not change: the restaurant, the items with their options at
 * the prices charged, the delivery fee and total paid in cash, the address and the notes
 * (docs/design/modules/orders.md). Its status is in its {@link OrderVersion}.
 */
export class Order {
    /**
     * An order from its fields. It must have lines whose prices make its subtotal, and any amount
     * to pay with must cover its total.
     */
    static create(fields: FieldsOf<Order>): Order {
        const { id, lines, prices, payWith } = fields;
        const subtotal = lines.reduce((sum, line) => sum + line.linePrice(), 0);
        const isValid =
            !lines.isEmpty() &&
            subtotal === prices.itemsSubtotal &&
            (payWith === null || prices.canBePaidWith(payWith));
        if (!isValid) {
            throw new RangeError(`Order ${id} needs lines that make its prices, paid in full.`);
        }
        return new Order(
            id,
            fields.number,
            fields.customerId,
            fields.restaurantId,
            fields.restaurantName,
            lines,
            prices,
            payWith,
            fields.noteForRestaurant,
            fields.deliveryAddress,
            fields.placedAt,
        );
    }

    declare private readonly brand: never;

    private constructor(
        /** Which order it is. */
        readonly id: OrderId,
        /** Its number, which the customer and support read. */
        readonly number: OrderNumber,
        /** The customer who placed it. */
        readonly customerId: CustomerId,
        /** The restaurant it is from. */
        readonly restaurantId: RestaurantId,
        /** The restaurant's name when it was placed, as the history and receipt show it. */
        readonly restaurantName: string,
        /** Its items, with their options and quantities, at the prices charged. */
        readonly lines: List<OrderLine>,
        /** The items subtotal, the delivery fee, and the total to pay in cash. */
        readonly prices: PriceBreakdown,
        /** What the customer will pay with, so the driver brings change; null if not said. */
        readonly payWith: Money | null,
        /** The note for the restaurant from the cart; empty for none. */
        readonly noteForRestaurant: string,
        /** The address it is delivered to, as it was when placed, with its driver instructions. */
        readonly deliveryAddress: Address,
        /** When it was placed. */
        readonly placedAt: Instant,
    ) {
        Object.freeze(this);
    }

    /** The change the driver brings, or null when the customer did not say what they pay with. */
    changeDue(): Money | null {
        return this.payWith === null ? null : this.prices.changeFrom(this.payWith);
    }
}
