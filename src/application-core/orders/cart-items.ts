import type { Cart } from '../../domain/cart/cart';
import type { IOrderItemRequest } from './order-item-request';

/** The items of the cart checked out, as quoting and placing send them. */
export function orderItemsOf(cart: Cart): readonly IOrderItemRequest[] {
    const items = cart.lines.map((line): IOrderItemRequest => ({
        menuItemId: line.menuItemId,
        optionIds: line.options.map((option) => option.id).toArray(),
        quantity: line.quantity,
    }));
    return items.toArray();
}
