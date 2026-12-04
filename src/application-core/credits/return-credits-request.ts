import type { CreditSpendId } from '../../domain/credits/credit-spend-id';
import type { IdempotencyKey } from '../../domain/system/ids/idempotency-key';

/** A return of a whole spend, because its order was declined or cancelled (FND-69). */
export interface IReturnCreditsRequest {
    /** The call's GUID: sending it again returns nothing more, and gives the same spend (O-3). */
    readonly idempotencyKey: IdempotencyKey;
    /** The spend that comes back. */
    readonly spendId: CreditSpendId;
}
