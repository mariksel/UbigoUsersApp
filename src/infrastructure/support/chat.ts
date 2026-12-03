import type { List } from 'immutable';

import type { CustomerId } from '../../domain/account/customer-id';
import type { IChatMessage } from '../../domain/support/chat-message';
import type { ConversationId } from '../../domain/support/conversation-id';
import type { OrderId } from '../../domain/system/ids/order-id';
import type { Instant } from '../../domain/system/time/instant';

/** A reply the fake support agent will send when its time comes. */
export interface IPendingReply {
    /** What it says. */
    readonly text: string;
    /** When it is sent. */
    readonly dueAt: Instant;
}

/**
 * A conversation as the fake backend holds it: whose it is, what it is about, its messages, and
 * the fake support agent's replies still to come, which are kept with their due times so they
 * arrive even if the app was closed meanwhile.
 */
export interface IChat {
    /** The conversation. */
    readonly conversationId: ConversationId;
    /** The customer it belongs to. */
    readonly customerId: CustomerId;
    /** The order it is about; `null` for a general conversation. */
    readonly orderId: OrderId | null;
    /** Its messages, oldest first. */
    readonly messages: List<IChatMessage>;
    /** The fake support agent's replies still to come, earliest first. */
    readonly pendingReplies: List<IPendingReply>;
}
