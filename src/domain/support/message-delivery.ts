/** Where a customer's message is on its way to support, as the chat shows it. */
export const MessageDelivery = {
    /** Sent to the backend, with no answer yet. */
    Sending: 'sending',
    /** The backend has it. */
    Sent: 'sent',
    /** It did not reach the backend; the customer can retry it. */
    Failed: 'failed',
} as const;

/** One of the values of {@link MessageDelivery}. */
export type MessageDelivery = (typeof MessageDelivery)[keyof typeof MessageDelivery];
