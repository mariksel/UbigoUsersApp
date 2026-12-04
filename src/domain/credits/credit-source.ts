/**
 * Where a credit grant came from (FND-66, FND-93). There are no referral credits: they were
 * offered and not chosen.
 */
export const CreditSource = {
    /** Cashback on a delivered order, at the rate of the promotion that offered it. */
    Cashback: 'cashback',
    /** A refund from support for a problem with an order, given as credits (FND-82). */
    SupportRefund: 'supportRefund',
    /** Goodwill from support when something went wrong. */
    SupportGoodwill: 'supportGoodwill',
    /** A reward from a promotion, such as a campaign or a loyalty stamp card. */
    PromotionReward: 'promotionReward',
    /** A redeemed gift card. */
    GiftCard: 'giftCard',
} as const;

/** One of the values of {@link CreditSource}. */
export type CreditSource = (typeof CreditSource)[keyof typeof CreditSource];

const SOURCES: readonly CreditSource[] = Object.values(CreditSource);

/** Every source of credits. */
export const CREDIT_SOURCES: readonly CreditSource[] = Object.freeze(SOURCES);
