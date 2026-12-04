/**
 * Why the orders backend refused a change to a delivery's parts, each a dotted code under Orders'
 * prefix that the UI shows in words from the text catalogue (FND-49,
 * docs/design/modules/orders.md).
 */
export const PartFailure = {
    /** The delivery would combine more than three restaurants or shops (FND-57). */
    TooManyRestaurants: 'order.tooManyRestaurants',
    /** A restaurant lies more than 2 km in a straight line from the first one (FND-57). */
    RestaurantTooFar: 'order.restaurantTooFar',
    /** The same restaurant is named twice, or is already in the delivery. */
    RestaurantRepeated: 'order.restaurantRepeated',
    /** The delivery has no part from that restaurant. */
    PartNotFound: 'order.partNotFound',
    /** The part's restaurant has answered, so it can no longer be cancelled (FND-61). */
    CannotCancelPart: 'order.cannotCancelPart',
    /** The part's restaurant has answered already, so Demo cannot answer for it. */
    PartNotWaiting: 'order.partNotWaiting',
    /**
     * Nothing can be added: the delivery is not being prepared, or the driver has picked up the
     * first restaurant's food (FND-55, FND-60).
     */
    CannotAddOn: 'order.cannotAddOn',
    /**
     * The addition makes the delivery more than 5 minutes later, and the customer has not
     * confirmed the new arrival (FND-60, FND-100).
     */
    LaterArrivalNotConfirmed: 'order.laterArrivalNotConfirmed',
} as const;

/** One of the values of {@link PartFailure}. */
export type PartFailure = (typeof PartFailure)[keyof typeof PartFailure];
