/**
 * Why the chat with support could not do what was asked. No one signed in fails as Account's
 * `session.ended`, and an order not found as reading it from Orders does.
 */
export const SupportFailure = {
    /** No such conversation, or it is not the signed-in customer's. */
    ConversationNotFound: 'support.conversationNotFound',
    /** The message has no text once trimmed. */
    EmptyMessage: 'support.emptyMessage',
} as const;

/** One of the values of {@link SupportFailure}. */
export type SupportFailure = (typeof SupportFailure)[keyof typeof SupportFailure];
