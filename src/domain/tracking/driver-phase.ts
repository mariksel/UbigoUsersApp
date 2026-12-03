/** Where the driver of an order is in the ride (docs/design/integrations/fake-backend.md). */
export const DriverPhase = {
    /** No driver yet: the restaurant has not accepted, or has not had one assigned. */
    NotAssigned: 'notAssigned',
    /** Assigned, riding to the restaurant. */
    ToRestaurant: 'toRestaurant',
    /** At the restaurant, waiting for the order. */
    AtRestaurant: 'atRestaurant',
    /** Picked the order up, riding to the address. */
    ToCustomer: 'toCustomer',
    /** At the address: the order is delivered. */
    Arrived: 'arrived',
    /** The order ended without a ride: declined or cancelled. */
    Off: 'off',
} as const;

/** One of the values of {@link DriverPhase}. */
export type DriverPhase = (typeof DriverPhase)[keyof typeof DriverPhase];
