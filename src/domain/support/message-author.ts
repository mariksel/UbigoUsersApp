/** Who wrote a message in a conversation with support. */
export const MessageAuthor = {
    /** The customer, in the app. */
    Customer: 'customer',
    /** Ubigo support; the fake support agent for now. */
    Support: 'support',
} as const;

/** One of the values of {@link MessageAuthor}. */
export type MessageAuthor = (typeof MessageAuthor)[keyof typeof MessageAuthor];
