import type { Instant } from '../system/time/instant';
import type { IdempotencyKey } from '../system/ids/idempotency-key';
import type { MessageAuthor } from './message-author';
import type { MessageId } from './message-id';

/** A message the backend has: one the customer sent, or support's reply. Text only. */
export interface IChatMessage {
    /** The backend's ID for it. */
    readonly id: MessageId;
    /** Who wrote it. */
    readonly author: MessageAuthor;
    /** What it says. */
    readonly text: string;
    /** When the backend had it. */
    readonly sentAt: Instant;
    /** The key the customer sent it with, so a retry is not sent twice; `null` for support's. */
    readonly idempotencyKey: IdempotencyKey | null;
}
