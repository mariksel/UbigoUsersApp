import type { IdempotencyKey } from '../../domain/system/ids/idempotency-key';

/** What a customer sends from the wallet to redeem a gift card's code (FND-93). */
export interface IRedeemGiftCardRequest {
    /** The code as typed: capitals or not, spaces and dashes between its groups or not. */
    readonly code: string;
    /** So a retry gives the redemption already made (O-3). */
    readonly idempotencyKey: IdempotencyKey;
}
