/**
 * How an order reaches the customer, which the customer chooses at checkout (FND-74): delivered
 * by a driver, or collected at the restaurant. Pickup has no delivery fee, no service fee and no
 * tip (FND-74, FND-100).
 */
export const Fulfilment = {
    /** A driver brings it to the customer's address. */
    Delivery: 'delivery',
    /** The customer collects it at the restaurant's counter. */
    Pickup: 'pickup',
} as const;

/** One of the values of {@link Fulfilment}. */
export type Fulfilment = (typeof Fulfilment)[keyof typeof Fulfilment];
