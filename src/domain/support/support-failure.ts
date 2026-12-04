/**
 * Why the chat with support, or with the driver, could not do what was asked. No one signed in
 * fails as Account's `session.ended`, and an order not found as reading it from Orders does.
 */
export const SupportFailure = {
    /** No such conversation, or it is not the signed-in customer's. */
    ConversationNotFound: 'support.conversationNotFound',
    /** The message has no text once trimmed. */
    EmptyMessage: 'support.emptyMessage',
    /** No driver has been assigned to the order yet, so there is no chat with one (FND-100). */
    DriverNotAssigned: 'support.driverNotAssigned',
    /**
     * Writing to the driver has ended: 1 hour after delivery, or once the order ended without
     * delivery (FND-100). The chat stays readable.
     */
    DriverChatClosed: 'support.driverChatClosed',
} as const;

/** One of the values of {@link SupportFailure}. */
export type SupportFailure = (typeof SupportFailure)[keyof typeof SupportFailure];
