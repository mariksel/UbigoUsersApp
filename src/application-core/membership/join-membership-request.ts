import type { CardId } from '../../domain/payments/card-id';
import type { IdempotencyKey } from '../../domain/system/ids/idempotency-key';

/** What a customer sends to join the membership (FND-78). */
export interface IJoinMembershipRequest {
    /** The saved card each paid month is charged to, from the end of the free trial. */
    readonly cardId: CardId;
    /** So a retry joins once (O-3). */
    readonly idempotencyKey: IdempotencyKey;
}
