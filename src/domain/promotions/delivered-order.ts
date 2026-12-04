import type { CustomerId } from '../account/customer-id';
import type { OrderId } from '../system/ids/order-id';
import type { RestaurantId } from '../system/ids/restaurant-id';

/** A delivered order, as the promotions it earns read it: stamps per restaurant (FND-100). */
export interface IDeliveredOrder {
    /** The order. */
    readonly orderId: OrderId;
    /** The customer who ordered it. */
    readonly customerId: CustomerId;
    /** The restaurants it came from: one, or each part of a combined delivery. */
    readonly restaurantIds: readonly RestaurantId[];
}
