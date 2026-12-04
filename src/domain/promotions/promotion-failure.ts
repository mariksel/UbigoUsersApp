/**
 * Why a promo code does not apply to an order: each condition it can carry has its own code, so
 * the app tells the customer which one stops it (FND-71); and why a code cannot be used on an
 * order at all (FND-70); and why a free-dish stamp reward cannot be claimed (U189).
 */
export const PromotionFailure = {
    /** No promo code has this text. */
    CodeUnknown: 'promotion.codeUnknown',
    /** The code's start date has not come yet. */
    NotStarted: 'promotion.notStarted',
    /** The code's end date has passed. */
    Ended: 'promotion.ended',
    /** The code has been used as many times as it may be, by every customer together. */
    UsedUp: 'promotion.usedUp',
    /** The customer has used the code as many times as each customer may. */
    CustomerLimitReached: 'promotion.customerLimitReached',
    /** The order's food total is below the code's minimum. */
    BelowMinimum: 'promotion.belowMinimum',
    /** The code is for certain restaurants, and not this one. */
    WrongRestaurant: 'promotion.wrongRestaurant',
    /** The code is for certain food categories, and not this restaurant's. */
    WrongCategory: 'promotion.wrongCategory',
    /** The code is for certain cities, and not this restaurant's. */
    WrongCity: 'promotion.wrongCity',
    /** The code is for new customers only. */
    NewCustomersOnly: 'promotion.newCustomersOnly',
    /** The code was sent to certain customers, and not to this one. */
    NotForCustomer: 'promotion.notForCustomer',
    /** The code is a member-only deal, and the customer is not a member (FND-78). */
    MembersOnly: 'promotion.membersOnly',
    /** The order already carries another promo code: at most one per order (FND-70). */
    OneCodePerOrder: 'promotion.oneCodePerOrder',
    /** The free-dish reward claimed is not one the customer has (U189). */
    RewardNotFound: 'promotion.rewardNotFound',
    /** The free-dish reward claimed was earned more than 30 days ago (U189). */
    RewardExpired: 'promotion.rewardExpired',
    /** The free-dish reward claimed has been had already, on another order (U189). */
    RewardUsed: 'promotion.rewardUsed',
    /** The free-dish reward claimed is another restaurant's, which the order is not from. */
    RewardWrongRestaurant: 'promotion.rewardWrongRestaurant',
} as const;

/** One of the values of {@link PromotionFailure}. */
export type PromotionFailure = (typeof PromotionFailure)[keyof typeof PromotionFailure];
