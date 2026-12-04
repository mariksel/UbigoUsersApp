import type { PaymentId } from '../../domain/payments/payment-id';
import type { IdempotencyKey } from '../../domain/system/ids/idempotency-key';
import type { Money } from '../../domain/system/money/numbers';

/** Giving back some or all of a card payment to its card (FND-82, FND-100). */
export interface IRefundRequest {
    /** The payment to give back some of. */
    readonly paymentId: PaymentId;
    /** How much to give back, above 0, and no more than is left of the payment. */
    readonly amount: Money;
    /** So a retry refunds once: the same key gives the refund already made (O-3). */
    readonly idempotencyKey: IdempotencyKey;
}
