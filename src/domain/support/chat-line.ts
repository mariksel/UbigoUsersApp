import type { Instant } from '../system/time/instant';
import type { MessageAuthor } from './message-author';
import type { MessageDelivery } from './message-delivery';

/** One message as the chat shows it, whether the backend has it or not. */
export interface IChatLine {
    /** What tells it apart: the backend's ID, or the key of a message not sent yet. */
    readonly key: string;
    /** Who wrote it. */
    readonly author: MessageAuthor;
    /** What it says. */
    readonly text: string;
    /** When it was sent, or written when it is not sent yet. */
    readonly at: Instant;
    /** Whether it is sending, sent, or failed with a retry. */
    readonly delivery: MessageDelivery;
}
