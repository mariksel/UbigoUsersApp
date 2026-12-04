import type { Address } from '../../domain/addresses/address';
import type { IdempotencyKey } from '../../domain/system/ids/idempotency-key';
import type { RestaurantId } from '../../domain/system/ids/restaurant-id';
import type { Money } from '../../domain/system/money/numbers';
import type { Instant } from '../../domain/system/time/instant';
import type { IOrderItemRequest } from './order-item-request';

/** One restaurant's or shop's items in a delivery. */
export interface IDeliveryPartRequest {
    /** The restaurant or shop. */
    readonly restaurantId: RestaurantId;
    /** Its items, from the cart. */
    readonly items: readonly IOrderItemRequest[];
}

/**
 * What placing a delivery from several restaurants sends (FND-55): each restaurant's items in
 * the cart's order, the first being the cart's first restaurant, with the notes and cash details
 * a single order sends.
 */
export interface IPlaceDeliveryRequest {
    /** Each restaurant's part, the cart's first restaurant first. */
    readonly parts: readonly IDeliveryPartRequest[];
    /** Where it is to be delivered. */
    readonly deliveryAddress: Address;
    /** The cart's note for the restaurants; empty for none. */
    readonly noteForRestaurant: string;
    /** The amount the customer will pay with, so the driver brings change; null if not said. */
    readonly payWith: Money | null;
    /** A new GUID for each delivery, kept for its retries, so a retry cannot make two. */
    readonly idempotencyKey: IdempotencyKey;
}

/**
 * What adding another restaurant's items to a placed delivery asks the backend to price and time
 * (FND-60).
 */
export interface IAddOnRequest {
    /** The restaurant or shop added. */
    readonly restaurantId: RestaurantId;
    /** Its items. */
    readonly items: readonly IOrderItemRequest[];
}

/** What adding to a placed delivery sends: the addition, and the customer's confirmation. */
export interface IAddToDeliveryRequest extends IAddOnRequest {
    /**
     * The later arrival the customer confirmed, as the add-on quote gave it, or null when none
     * was asked for. An addition that needs confirming and makes the delivery later than this is
     * refused, and nothing is added (FND-60, FND-100).
     */
    readonly confirmedArrivalAt: Instant | null;
    /** A new GUID for each addition, kept for its retries, so a retry cannot add twice. */
    readonly idempotencyKey: IdempotencyKey;
    /**
     * The credits the customer chose to put toward what the addition costs, up to it; not given
     * or nothing, none. The rest is paid as the order is: the same card, or the cash due grows
     * (FND-100, U158).
     */
    readonly creditsToUse?: Money;
}
