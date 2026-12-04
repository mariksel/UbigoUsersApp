/**
 * What kind of place a restaurant is (FND-86, FND-99): a restaurant, or a shop of some kind, under
 * the code word `restaurant`. A shop shares a restaurant's lists, page, cart and order flow, and
 * its products are its menu. Ubigo's own store is a shop of Ubigo's kind (FND-97). The kinds are
 * those the records name; the full list is still to be settled (I02-E08-002).
 */
export const RestaurantKind = {
    /** A restaurant, which cooks: it has cuisines and a price level. */
    Restaurant: 'restaurant',
    /** A grocery or supermarket. */
    Grocery: 'grocery',
    /** A pharmacy, which lists over-the-counter products only (FND-87). */
    Pharmacy: 'pharmacy',
    /** A florist. */
    Florist: 'florist',
    /** An electronics shop. */
    Electronics: 'electronics',
    /** Ubigo's own store, whose products come from Ubigo's warehouses (FND-97). */
    Ubigo: 'ubigo',
} as const;

/** One of the values of {@link RestaurantKind}. */
export type RestaurantKind = (typeof RestaurantKind)[keyof typeof RestaurantKind];
