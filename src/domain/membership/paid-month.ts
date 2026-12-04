import type { PaymentId } from '../payments/payment-id';
import type { Instant } from '../system/time/instant';

/** A month of the membership that was paid for, charged to the card at its start (FND-78). */
export interface IPaidMonth {
    /** When the month starts. */
    readonly startsAt: Instant;
    /** The card payment that paid for it. */
    readonly paymentId: PaymentId;
}
