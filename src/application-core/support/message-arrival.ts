import type { IChatMessage } from '../../domain/support/chat-message';
import type { ConversationId } from '../../domain/support/conversation-id';
import type { OrderId } from '../../domain/system/ids/order-id';

/** A message the backend added to one of the signed-in customer's conversations. */
export interface IMessageArrival {
    /** The conversation it is in. */
    readonly conversationId: ConversationId;
    /** The order that conversation is about; `null` for a general one. */
    readonly orderId: OrderId | null;
    /** The message, such as support's reply. */
    readonly message: IChatMessage;
    /**
     * Whether it arrived while no one was watching, such as while the app was closed, and is told
     * only now: the app lists it, but raises no banner for it.
     */
    readonly isCatchUp: boolean;
}
