import type { CustomerId } from '../account/customer-id';
import type { CartLine } from '../cart/cart-line';
import type { RestaurantId } from '../system/ids/restaurant-id';

/** One line of a group order's shared cart, labelled with the member who added it (FND-75). */
export interface IGroupOrderLine {
    /** The member whose line it is. */
    readonly memberId: CustomerId;
    /** The restaurant the item is from. */
    readonly restaurantId: RestaurantId;
    /** The item, its options and quantity, at the prices the menu showed, as a cart's line. */
    readonly line: CartLine;
}
