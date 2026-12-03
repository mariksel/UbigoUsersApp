import { List } from 'immutable';

import type { FieldsOf } from '../system/classes/fields-of';
import type { RestaurantId } from '../system/ids/restaurant-id';
import type { Count } from '../system/math/math';
import { toCount } from '../system/math/math';
import { sumMoney } from '../system/money/money';
import type { Money } from '../system/money/numbers';
import type { Result } from '../system/results/result';
import { fail, succeed } from '../system/results/result';
import type { ItemChoice } from '../restaurants/item-choice';
import type { Restaurant } from '../restaurants/restaurant';
import { CartFailure } from './cart-failure';
import { CartLine } from './cart-line';

/**
 * What the customer is about to order: one restaurant's items, with their options and
 * quantities, and one note for the restaurant (REQ-CART-1 to REQ-CART-4). It is kept on the
 * device and sent to the backend only when the order is placed (docs/design/modules/cart.md).
 */
export class Cart {
    /** A cart from its fields, whose lines must be different choices. */
    static create(fields: FieldsOf<Cart>): Cart {
        const { lines } = fields;
        const keys = lines.map((line) => line.key()).toSet();
        if (keys.size !== lines.size) {
            throw new RangeError('A cart has one line for each item and its options.');
        }
        return new Cart(fields.restaurantId, fields.restaurantName, lines, fields.note);
    }

    /** A new, empty cart for a restaurant. */
    static createNew(restaurant: Restaurant): Cart {
        const lines = List<CartLine>();
        return new Cart(restaurant.id, restaurant.name, lines, '');
    }

    declare private readonly brand: never;

    private constructor(
        /** The one restaurant it orders from. */
        readonly restaurantId: RestaurantId,
        /** The restaurant's name, as the cart shows it. */
        readonly restaurantName: string,
        /** Its lines, in the order they were added. */
        readonly lines: List<CartLine>,
        /** The note for the restaurant, sent with the order; empty for none. */
        readonly note: string,
    ) {
        Object.freeze(this);
    }

    /** Whether it has no items. */
    isEmpty(): boolean {
        return this.lines.isEmpty();
    }

    /** How many items it holds, counting each line's quantity (REQ-CART-7). */
    itemCount(): Count {
        const count = this.lines.reduce((sum, line) => sum + line.quantity, 0);
        return toCount(count);
    }

    /** The items subtotal, at the prices the menu showed (REQ-CART-5). */
    subtotal(): Money {
        const prices = this.lines.map((line) => line.linePrice());
        return sumMoney(prices);
    }

    /** One of its lines, by its key, or `undefined` when it has none of that key. */
    line(key: string): CartLine | undefined {
        return this.lines.find((line) => line.key() === key);
    }

    /**
     * This cart with an item added: to the line of the same item and options when there is one,
     * or as a new line. An item from another restaurant is refused (REQ-CART-1, REQ-CART-2).
     */
    add(
        restaurantId: RestaurantId,
        choice: ItemChoice,
        quantity: Count,
    ): Result<Cart, CartFailure> {
        if (restaurantId !== this.restaurantId) {
            return fail(CartFailure.OtherRestaurant);
        }
        const added = CartLine.ofChoice(choice, quantity);
        const key = added.key();
        const index = this.lines.findIndex((line) => line.key() === key);
        // Not `get(index)`: Immutable.js reads -1, for no line found, as the last line.
        const existing = index === -1 ? undefined : this.lines.get(index);
        const lines =
            existing === undefined
                ? this.lines.push(added)
                : this.mergedAt(index, existing, quantity);
        const cart = this.withLines(lines);
        return succeed(cart);
    }

    /** This cart with a line's quantity changed; a quantity of 0 removes the line (REQ-CART-3). */
    withQuantity(key: string, quantity: Count): Cart {
        if (quantity === 0) {
            return this.without(key);
        }
        const lines = this.lines.map((line) =>
            line.key() === key ? line.withQuantity(quantity) : line,
        );
        return this.withLines(lines);
    }

    /** This cart without a line (REQ-CART-3). */
    without(key: string): Cart {
        const lines = this.lines.filter((line) => line.key() !== key);
        return this.withLines(lines);
    }

    /** This cart with another note for the restaurant (REQ-CART-4). */
    withNote(note: string): Cart {
        return new Cart(this.restaurantId, this.restaurantName, this.lines, note);
    }

    private mergedAt(index: number, existing: CartLine, quantity: Count): List<CartLine> {
        const total = toCount(existing.quantity + quantity);
        const merged = existing.withQuantity(total);
        return this.lines.set(index, merged);
    }

    private withLines(lines: List<CartLine>): Cart {
        return new Cart(this.restaurantId, this.restaurantName, lines, this.note);
    }
}
