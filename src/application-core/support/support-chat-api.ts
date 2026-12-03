import type { IChatMessage } from '../../domain/support/chat-message';
import type { Conversation } from '../../domain/support/conversation';
import type { SupportFailure } from '../../domain/support/support-failure';
import type { OrderId } from '../../domain/system/ids/order-id';
import type { NetworkFailure } from '../../domain/system/results/network-failure';
import type { Result } from '../../domain/system/results/result';
import type { AccountFailure } from '../account/account-failure';
import type { ReadOrderFailure } from '../orders/orders-api';
import type { IMessageArrival } from './message-arrival';
import type { ISendMessageRequest } from './send-message-request';
import type { ISubscription } from '../system/subscription';

/**
 * Why a conversation could not be opened: the chat needs sign-in, since support must know who
 * writes, and an order's conversation needs the signed-in customer's order.
 */
export type OpenConversationFailure = typeof AccountFailure.SessionEnded | ReadOrderFailure;

/** Why a message could not be sent. */
export type SendMessageFailure =
    | typeof AccountFailure.SessionEnded
    | typeof SupportFailure.ConversationNotFound
    | typeof SupportFailure.EmptyMessage
    | NetworkFailure;

/**
 * The backend's chat with support: the signed-in customer's conversations, sending, and new
 * messages as they arrive (docs/design/modules/support.md). The fake is `FakeSupportChatApi`,
 * whose support agent replies on its own after a delay on the clock.
 */
export abstract class SupportChatApi {
    /**
     * The signed-in customer's conversation about an order, or their general one when the order
     * is `null`, with its messages; started empty when there is none yet.
     */
    abstract openConversation(
        orderId: OrderId | null,
    ): Promise<Result<Conversation, OpenConversationFailure>>;

    /**
     * Sends a customer's message. Sending again with the same key returns the message already
     * sent, so a retry cannot send it twice.
     */
    abstract sendMessage(
        request: ISendMessageRequest,
    ): Promise<Result<IChatMessage, SendMessageFailure>>;

    /**
     * Calls back with each message the backend adds to the signed-in customer's conversations
     * from now on, such as support's replies, as it arrives.
     */
    abstract watchMessages(listener: (arrival: IMessageArrival) => void): ISubscription;
}
