import type { GiftCardAmount } from '../../domain/gift-cards/gift-card-amount';
import type { CardId } from '../../domain/payments/card-id';
import type { IdempotencyKey } from '../../domain/system/ids/idempotency-key';

/** What a customer sends to buy a gift card for someone else (FND-93). */
export interface IBuyGiftCardRequest {
    /** Its amount: 1,000, 2,000 or 5,000 ALL. */
    readonly amount: GiftCardAmount;
    /** The saved card to pay with. */
    readonly cardId: CardId;
    /** So a retry buys one card and charges once (O-3). */
    readonly idempotencyKey: IdempotencyKey;
}
