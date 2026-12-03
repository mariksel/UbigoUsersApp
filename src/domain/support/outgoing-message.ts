import type { Instant } from '../system/time/instant';
import type { IdempotencyKey } from '../system/ids/idempotency-key';
import type { MessageDelivery } from './message-delivery';

/** A customer's message that the backend does not have yet: sending, or failed. */
export interface IOutgoingMessage {
    /** The key it is sent with, and sent again with on a retry. */
    readonly idempotencyKey: IdempotencyKey;
    /** What it says. */
    readonly text: string;
    /** When the customer sent it. */
    readonly writtenAt: Instant;
    /** Sending or failed; a sent message is an {@link IChatMessage}. */
    readonly delivery: MessageDelivery;
}
