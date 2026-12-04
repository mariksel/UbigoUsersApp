import type { ExpiryMonth, ExpiryYear } from '../../domain/payments/numbers';
import type { IdempotencyKey } from '../../domain/system/ids/idempotency-key';

/**
 * What a customer sends to save a card (FND-79). The number goes to the payment provider only:
 * the app keeps its brand, last four digits and expiry, never the number itself (FND-94).
 */
export interface ISaveCardRequest {
    /** The card number as typed; spaces and dashes between its digits are ignored. */
    readonly cardNumber: string;
    /** The month it expires at the end of. */
    readonly expiryMonth: ExpiryMonth;
    /** The year it expires in. */
    readonly expiryYear: ExpiryYear;
    /** So a retry saves the card once (O-3). */
    readonly idempotencyKey: IdempotencyKey;
}
