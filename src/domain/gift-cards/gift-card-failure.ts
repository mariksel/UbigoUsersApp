/**
 * Why the gift cards backend refused a call, each a dotted code the UI shows in words from the
 * text catalogue (docs/design/modules/gift-cards.md). No one signed in fails with
 * `session.ended`, a card payment as Payments' failures do, and the backend out of reach with
 * `network.unavailable`.
 */
export const GiftCardFailure = {
    /** No gift card has this code. */
    CodeNotFound: 'giftCard.notFound',
    /** The gift card has been redeemed already, and adds credits only once. */
    AlreadyRedeemed: 'giftCard.alreadyRedeemed',
    /** The gift card was not redeemed within 12 months of its purchase (FND-100). */
    Expired: 'giftCard.expired',
} as const;

/** One of the values of {@link GiftCardFailure}. */
export type GiftCardFailure = (typeof GiftCardFailure)[keyof typeof GiftCardFailure];
