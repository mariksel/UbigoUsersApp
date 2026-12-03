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
    /** The amount the customer will pay with is less than the total (REQ-CHK-6). */
    PayWithTooLow: 'order.payWithTooLow',
    /** No such order, or it is not the signed-in customer's. */
    NotFound: 'order.notFound',
    /** The restaurant has answered, so only support can cancel now (FND-16). */
    CannotCancel: 'order.cannotCancel',
    /** The order has no step to come, so it cannot be advanced. */
    NothingToAdvance: 'order.nothingToAdvance',
    /** The backend could not be reached. */
    NetworkUnavailable: 'network.unavailable',
} as const;

/** One of the values of {@link OrderFailure}. */
export type OrderFailure = (typeof OrderFailure)[keyof typeof OrderFailure];
