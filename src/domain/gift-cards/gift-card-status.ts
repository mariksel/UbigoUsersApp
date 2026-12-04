import type { Instant } from '../system/time/instant';
import type { GiftCard } from './gift-card';

/** Where a bought gift card stands, as its buyer sees it (FND-100). */
export const GiftCardStatus = {
    /** Not redeemed yet, and its code still works. */
    Unredeemed: 'unredeemed',
    /** Redeemed, its amount added to someone's credits. */
    Redeemed: 'redeemed',
    /** Not redeemed within 12 months of its purchase; its code no longer works. */
    Expired: 'expired',
} as const;

/** One of the values of {@link GiftCardStatus}. */
export type GiftCardStatus = (typeof GiftCardStatus)[keyof typeof GiftCardStatus];

/** Where a gift card stands at a moment, given when it was redeemed, or `null` if it was not. */
export function giftCardStatusAt(
    giftCard: GiftCard,
    redeemedAt: Instant | null,
    now: Instant,
): GiftCardStatus {
    if (redeemedAt !== null) {
        return GiftCardStatus.Redeemed;
    }
    const expiresAt = giftCard.expiresAt();
    return now.isAtOrAfter(expiresAt) ? GiftCardStatus.Expired : GiftCardStatus.Unredeemed;
}
