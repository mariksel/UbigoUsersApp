import type { Address } from '../../domain/addresses/address';
import type { IdempotencyKey } from '../../domain/system/ids/idempotency-key';
import type { RestaurantId } from '../../domain/system/ids/restaurant-id';
import type { Money } from '../../domain/system/money/numbers';
import type { IOrderItemRequest } from './order-item-request';

/** What checkout asks the backend to price: one restaurant's items, delivered to an address. */
export interface IQuoteRequest {
    /** The restaurant. */
    readonly restaurantId: RestaurantId;
    /** The items, from the cart. */
    readonly items: readonly IOrderItemRequest[];
    /** Where it is to be delivered. */
    readonly deliveryAddress: Address;
}

/** What placing an order sends: the quote's request, the notes, and the cash details. */
export interface IPlaceOrderRequest extends IQuoteRequest {
    /** The cart's note for the restaurant; empty for none. */
    readonly noteForRestaurant: string;
    /** The amount the customer will pay with, so the driver brings change; null if not said. */
    readonly payWith: Money | null;
    /** A new GUID for each order, kept for its retries, so a retry cannot make two orders. */
    readonly idempotencyKey: IdempotencyKey;
}
