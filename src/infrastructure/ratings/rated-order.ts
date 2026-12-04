import type { IDeliveryParts } from '../../application-core/orders/delivery-parts';
import type { OrderArrangements } from '../../domain/orders/order-arrangements';
import type { RestaurantId } from '../../domain/system/ids/restaurant-id';

/** What the Ratings fake needs to know of an order to check a rating of it. */
export interface IRatedOrder {
    /** The restaurants it came from, each to be given food stars, in the order's order. */
    readonly restaurantIds: readonly RestaurantId[];
    /** Whether it was picked up, so it has no delivery to rate (FND-100). */
    readonly isPickup: boolean;
}

/**
 * What a rating of an order is checked against, from what Orders gives of it: the restaurants of
 * its parts that went ahead, in the order they were placed and added, one for most orders and
 * each of a combined delivery's (FND-63), a part declined or cancelled having nothing to rate,
 * and Ubigo's products, whose part has no status of its own (U217), not rated at all, so food
 * stars for them are refused (U228); and whether the customer collected it, which rates the food
 * only (FND-100, U156).
 */
export function ratedOrderOf(
    delivery: IDeliveryParts,
    arrangements: OrderArrangements,
): IRatedOrder {
    const restaurantIds = delivery.parts
        .filter(({ version }) => version !== null && !version.hasDropped())
        .map(({ part }) => part.restaurantId);
    const rated: IRatedOrder = {
        restaurantIds: Object.freeze(restaurantIds),
        isPickup: arrangements.isPickup(),
    };
    return Object.freeze(rated);
}
