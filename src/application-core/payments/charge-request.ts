import type { CardId } from '../../domain/payments/card-id';
import type { PaymentPurpose } from '../../domain/payments/payment-purpose';
import type { IdempotencyKey } from '../../domain/system/ids/idempotency-key';
import type { Money } from '../../domain/system/money/numbers';

/** A charge to one of the customer's saved cards, taken in full at once (FND-100). */
export interface IChargeRequest {
    /** The saved card to charge. */
    readonly cardId: CardId;
    /** How much to charge, above 0. */
    readonly amount: Money;
    /** What it pays for. */
    readonly purpose: PaymentPurpose;
    /** So a retry charges once: the same key gives the payment already made (O-3). */
    readonly idempotencyKey: IdempotencyKey;
}
