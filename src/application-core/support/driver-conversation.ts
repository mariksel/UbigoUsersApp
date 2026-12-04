import type { Conversation } from '../../domain/support/conversation';

/** The chat with an order's driver, as the customer opens it in the order (FND-100). */
export interface IDriverConversation {
    /** The conversation, with its messages. */
    readonly conversation: Conversation;
    /**
     * Whether the customer can still write: until 1 hour after delivery; after that it is only
     * read.
     */
    readonly isWritable: boolean;
}
