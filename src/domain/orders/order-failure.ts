/**
 * Why the orders backend could not do what was asked, each a dotted code the UI shows in words
 * from the text catalogue (docs/design/modules/orders.md,
 * docs/design/integrations/fake-backend.md).
 */
export const OrderFailure = {
    /** The order has no items. */
    NoItems: 'order.noItems',
    /** The restaurant is closed now. */
    RestaurantClosed: 'restaurant.closed',
    /** The address is out of the restaurant's range. */
    OutOfRange: 'restaurant.outOfRange',
    /** No such restaurant. */
    RestaurantNotFound: 'restaurant.notFound',
    /** An item or option is no longer on the menu, or the options chosen are not allowed. */
    ItemUnavailable: 'order.itemUnavailable',
    /**
     * No warehouse in range holds every Ubigo product asked for, so they are out of stock there
     * (U204).
     */
    OutOfStock: 'order.outOfStock',
    /** The amount the customer will pay with is less than the total (REQ-CHK-6). */
    PayWithTooLow: 'order.payWithTooLow',
    /** No such order, or it is not the signed-in customer's. */
    NotFound: 'order.notFound',
    /** The restaurant has answered, so only support can cancel now (FND-16). */
    CannotCancel: 'order.cannotCancel',
    /** The order has no step to come, so it cannot be advanced. */
    NothingToAdvance: 'order.nothingToAdvance',
    /** The customer already has five orders in progress (FND-64, FND-100). */
    TooManyInProgress: 'order.tooManyInProgress',
    /** A tip was chosen for an order that offers none, such as a pickup order (FND-100). */
    TipNotOffered: 'order.tipNotOffered',
    /** A tip after delivery of nothing. */
    TipEmpty: 'order.tipEmpty',
    /** The order is not delivered, so no tip can be added after delivery yet (FND-80). */
    NotDelivered: 'order.notDelivered',
    /** The order is delivered or has ended, so Demo cannot make its delivery later. */
    CannotDelay: 'order.cannotDelay',
    /** A tip after delivery was already added, with the order's one rating (FND-80). */
    TipAlreadyAdded: 'order.tipAlreadyAdded',
    /** The backend could not be reached. */
    NetworkUnavailable: 'network.unavailable',
} as const;

/** One of the values of {@link OrderFailure}. */
export type OrderFailure = (typeof OrderFailure)[keyof typeof OrderFailure];
