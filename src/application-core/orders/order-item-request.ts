import type { Count } from '../../domain/system/math/math';
import type { MenuItemId } from '../../domain/restaurants/menu-item-id';
import type { OptionId } from '../../domain/restaurants/option-id';

/** One item to order: a menu item, the options chosen for it, and how many. */
export interface IOrderItemRequest {
    /** The menu item. */
    readonly menuItemId: MenuItemId;
    /** The options chosen for it; none for an item with no options. */
    readonly optionIds: readonly OptionId[];
    /** How many, at least one. */
    readonly quantity: Count;
}
