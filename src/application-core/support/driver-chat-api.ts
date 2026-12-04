import type { IChatMessage } from '../../domain/support/chat-message';
import type { SupportFailure } from '../../domain/support/support-failure';
import type { OrderId } from '../../domain/system/ids/order-id';
import type { NetworkFailure } from '../../domain/system/results/network-failure';
import type { Result } from '../../domain/system/results/result';
import type { AccountFailure } from '../account/account-failure';
import type { ReadOrderFailure } from '../orders/orders-api';
import type { ISubscription } from '../system/subscription';
import type { IDriverConversation } from './driver-conversation';
import type { IMessageArrival } from './message-arrival';
import type { ISendMessageRequest } from './send-message-request';

/**
 * Why the chat with an order's driver could not be opened: it needs sign-in and the signed-in
 * customer's order, which must have a driver assigned (FND-100).
 */
export type OpenDriverConversationFailure =
    | typeof AccountFailure.SessionEnded
    | typeof SupportFailure.DriverNotAssigned
    | ReadOrderFailure;

/** Why a message to the driver could not be sent. */
export type SendDriverMessageFailure =
    | typeof AccountFailure.SessionEnded
    | typeof SupportFailure.ConversationNotFound
    | typeof SupportFailure.EmptyMessage
    | typeof SupportFailure.DriverNotAssigned
    | typeof SupportFailure.DriverChatClosed
    | ReadOrderFailure
    | NetworkFailure;

/**
 * The backend's chat with the driver: a second kind of conversation in Support, tied to one
 * order (FND-90, FND-99, docs/design/modules/support.md). It opens when a driver is assigned;
 * the customer can write until 1 hour after delivery, and then it stays readable in the order
 * (FND-100). There is no call to the driver. It reuses the support chat's
 * conversations, messages and idempotency keys, but its conversations are kept apart: a driver
 * conversation's ID is unknown to `SupportChatApi`, and the other way round. The fake is
 * `FakeDriverChatApi`.
 */
export abstract class DriverChatApi {
    /**
     * The signed-in customer's conversation with the driver of an order, with its messages and
     * whether they can still write; started empty when there is none yet. There is none before a
     * driver is assigned.
     */
    abstract openDriverConversation(
        orderId: OrderId,
    ): Promise<Result<IDriverConversation, OpenDriverConversationFailure>>;

    /**
     * Sends a customer's message to the driver, until 1 hour after delivery. Sending again
     * with the same key returns the message already sent, so a retry cannot send it twice (O-3).
     */
    abstract sendDriverMessage(
        request: ISendMessageRequest,
    ): Promise<Result<IChatMessage, SendDriverMessageFailure>>;

    /**
     * Calls back with each message a driver adds to the signed-in customer's conversations with
     * drivers from now on, as it arrives. Support's replies come through `SupportChatApi` only.
     */
    abstract watchDriverMessages(listener: (arrival: IMessageArrival) => void): ISubscription;
}
