/**
 * Which price part a promotion's amount comes off (FND-65, FND-71): the food, or the delivery
 * fee, as a cheaper delivery or a code for the delivery fee only does.
 */
export const PromotionTarget = {
    /** The food total. */
    Food: 'food',
    /** The delivery fee. */
    DeliveryFee: 'deliveryFee',
} as const;

/** One of the values of {@link PromotionTarget}. */
export type PromotionTarget = (typeof PromotionTarget)[keyof typeof PromotionTarget];
