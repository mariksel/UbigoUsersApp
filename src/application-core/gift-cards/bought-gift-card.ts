import type { GiftCard } from '../../domain/gift-cards/gift-card';
import type { GiftCardStatus } from '../../domain/gift-cards/gift-card-status';
import type { Instant } from '../../domain/system/time/instant';

/**
 * A gift card the signed-in customer bought, as their list of bought cards shows it: the card
 * with its code, when it expires, and whether it has been redeemed (FND-100). Who redeemed it is
 * not shown.
 */
export interface IBoughtGiftCard {
    /** The card, with its code to share. */
    readonly giftCard: GiftCard;
    /** When its code stops working, unless it is redeemed first. */
    readonly expiresAt: Instant;
    /** When it was redeemed; `null` while it is not. */
    readonly redeemedAt: Instant | null;
    /** Where it stands now. */
    readonly status: GiftCardStatus;
}
