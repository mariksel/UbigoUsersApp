import { List } from 'immutable';

import { Cart } from '../../domain/cart/cart';
import type { Order } from '../../domain/orders/order';
import type { OrderLine } from '../../domain/orders/order-line';
import { ItemChoice } from '../../domain/restaurants/item-choice';
import type { Menu } from '../../domain/restaurants/menu';
import type { Restaurant } from '../../domain/restaurants/restaurant';

/** A past order's items in a new cart, and those left out as no longer on the menu. */
export interface IReorder {
    /** A new cart for the order's restaurant, with the items still on its menu. */
    readonly cart: Cart;
    /** The order's lines left out, so the app can say which (REQ-AFT-3). */
    readonly leftOut: List<OrderLine>;
}

/** One line in the new cart, or undefined when it is no longer on the menu as it was ordered. */
function choiceOf(line: OrderLine, menu: Menu): ItemChoice | undefined {
    const item = menu.item(line.menuItemId);
    if (item === undefined) {
        return undefined;
    }
    const optionIds = line.options.map((option) => option.id).toArray();
    const choice = ItemChoice.choose(item, optionIds);
    return choice.isOk ? choice.value : undefined;
}

/**
 * A past order again: its items and options in a new cart for its restaurant, at the menu's
 * current prices, leaving out what is no longer on the menu or no longer has those options
 * (docs/design/modules/orders.md). Replacing the current cart is asked first, by the use case.
 */
export function reorderCart(order: Order, restaurant: Restaurant, menu: Menu): IReorder {
    const empty = Cart.createNew(restaurant);
    const start: IReorder = { cart: empty, leftOut: List() };
    return order.lines.reduce((reorder, line): IReorder => {
        const choice = choiceOf(line, menu);
        const added =
            choice === undefined
                ? undefined
                : reorder.cart.add(restaurant.id, choice, line.quantity);
        if (added?.isOk !== true) {
            return { cart: reorder.cart, leftOut: reorder.leftOut.push(line) };
        }
        return { cart: added.value, leftOut: reorder.leftOut };
    }, start);
}
