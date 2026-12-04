/** Who wrote a message in a conversation with support, or with the driver (FND-90, FND-99). */
export const MessageAuthor = {
    /** The customer, in the app. */
    Customer: 'customer',
    /** Ubigo support; the fake support agent for now. */
    Support: 'support',
    /** The driver bringing the order, in the chat with the driver; the fake's hook for now. */
    Driver: 'driver',
} as const;

/** One of the values of {@link MessageAuthor}. */
export type MessageAuthor = (typeof MessageAuthor)[keyof typeof MessageAuthor];
