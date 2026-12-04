/** The kinds of promotion the app supports (FND-65). How each one works is settled separately. */
export const PromotionKind = {
    /** A promo code the customer types at checkout; at most one per order (FND-70, FND-71). */
    PromoCode: 'promoCode',
    /** A restaurant's deal, shown on its card and menu. */
    RestaurantDeal: 'restaurantDeal',
    /** Free or cheaper delivery. */
    Delivery: 'delivery',
    /** The automatic offer on a new customer's first order. */
    FirstOrder: 'firstOrder',
    /** Spend X, save Y: a discount once the food total reaches an amount. */
    SpendAndSave: 'spendAndSave',
    /** A time-limited campaign, platform-wide or by category or time of day. */
    Campaign: 'campaign',
    /** A combo or bundle deal a restaurant sets. */
    Combo: 'combo',
    /** A loyalty stamp card for a restaurant: every Nth order earns a reward. */
    LoyaltyStamps: 'loyaltyStamps',
} as const;

/** One of the values of {@link PromotionKind}. */
export type PromotionKind = (typeof PromotionKind)[keyof typeof PromotionKind];

const AUTOMATIC: readonly PromotionKind[] = [
    PromotionKind.RestaurantDeal,
    PromotionKind.Delivery,
    PromotionKind.FirstOrder,
    PromotionKind.SpendAndSave,
    PromotionKind.Campaign,
    PromotionKind.Combo,
];

/**
 * The automatic kinds, which apply on their own to every order they fit, all together (FND-70).
 * A promo code applies only when typed, and a stamp card rewards orders rather than pricing one.
 */
export const AUTOMATIC_KINDS: readonly PromotionKind[] = Object.freeze(AUTOMATIC);

/** Whether a kind applies on its own to the orders it fits. */
export const isAutomaticKind = (kind: PromotionKind): boolean => AUTOMATIC_KINDS.includes(kind);
