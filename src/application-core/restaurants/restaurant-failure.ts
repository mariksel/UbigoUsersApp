/** Why the backend could not give a restaurant. */
export const RestaurantFailure = {
    /** There is no restaurant with that ID. */
    NotFound: 'restaurant.notFound',
} as const;

/** One of the values of {@link RestaurantFailure}. */
export type RestaurantFailure = (typeof RestaurantFailure)[keyof typeof RestaurantFailure];
