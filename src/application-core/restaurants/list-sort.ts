/**
 * How a list of restaurants can be sorted (FND-83), each from best to worst: recommended, the
 * quickest delivery, the highest rating, the lowest delivery fee, or the nearest first. Without a
 * sort, a list keeps discovery's own order.
 */
export const ListSort = {
    /**
     * Open places first, then ranked by their stars less 0.5 for each kilometre away, an unrated
     * place counting as 4.0 stars; offers do not move a place (FND-100, U180 and U198).
     */
    Recommended: 'recommended',
    /** The soonest delivery first. */
    DeliveryTime: 'deliveryTime',
    /** The highest public rating first; restaurants with no ratings last. */
    Rating: 'rating',
    /** The lowest delivery fee to the place first. */
    DeliveryFee: 'deliveryFee',
    /** The nearest, in a straight line, first. */
    Distance: 'distance',
} as const;

/** One of the values of {@link ListSort}. */
export type ListSort = (typeof ListSort)[keyof typeof ListSort];
