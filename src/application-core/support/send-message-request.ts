import type { ConversationId } from '../../domain/support/conversation-id';
import type { IdempotencyKey } from '../../domain/system/ids/idempotency-key';

/** A customer's message to support, text only. */
export interface ISendMessageRequest {
    /** The conversation it goes in. */
    readonly conversationId: ConversationId;
    /** The GUID it is sent with, and sent again with on a retry, so it is not sent twice (O-3). */
    readonly idempotencyKey: IdempotencyKey;
    /** What it says; it must not be blank. */
    readonly text: string;
}
