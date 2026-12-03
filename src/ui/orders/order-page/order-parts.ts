import type { Type } from '@angular/core';

/**
 * The parts of an order's screen that other modules draw: the tracking of an order in progress
 * (Tracking, which uses Orders) and the rating of a delivered one (Ratings, which uses Orders).
 * Orders may use neither, so the route binds them, each loaded only when shown
 * (docs/design/modules/README.md).
 */
export const OrderPart = {
    /** Takes the order as `snapshot`, an `IOrderSnapshot`. */
    Tracking: 'tracking',
    /** Takes the order's ID as `orderId`. */
    Rating: 'rating',
} as const;

/** One of the values of {@link OrderPart}. */
export type OrderPart = (typeof OrderPart)[keyof typeof OrderPart];

/** Loads the component that draws a part of an order's screen: bound by the route. */
export abstract class OrderParts {
    /** The part's component, loaded when first shown. */
    abstract load(part: OrderPart): Promise<Type<unknown>>;
}
