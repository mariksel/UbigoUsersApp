import { List } from 'immutable';

import type { CustomerId } from '../../domain/account/customer-id';
import type { IChatMessage } from '../../domain/support/chat-message';
import { Conversation } from '../../domain/support/conversation';
import type { ConversationId } from '../../domain/support/conversation-id';
import type { IdempotencyKey } from '../../domain/system/ids/idempotency-key';
import { MessageAuthor } from '../../domain/support/message-author';
import type { MessageId } from '../../domain/support/message-id';
import type { IOutgoingMessage } from '../../domain/support/outgoing-message';
import type { OrderId } from '../../domain/system/ids/order-id';
import type { Instant } from '../../domain/system/time/instant';
import { byTime } from '../../domain/system/time/instant';
import { required } from '../../domain/system/validation/required';
import type { IChat, IPendingReply } from './chat';

/**
 * The fake backend's rules for conversations with support, as pure functions of a chat: they
 * return a new chat, and leave the one given unchanged.
 */

const byDueTime = (first: IPendingReply, second: IPendingReply): number =>
    byTime(first.dueAt, second.dueAt);

/** A conversation as the app sees it, its messages oldest first. */
export function conversationOf(chat: IChat): Conversation {
    const messages = chat.messages.sortBy((message) => message.sentAt.epochMilliseconds);
    const outbox = List<IOutgoingMessage>();
    return Conversation.create({
        id: chat.conversationId,
        orderId: chat.orderId,
        messages,
        outbox,
    });
}

/** A conversation with nothing in it yet. */
export function newChat(
    conversationId: ConversationId,
    customerId: CustomerId,
    orderId: OrderId | null,
): IChat {
    return { conversationId, customerId, orderId, messages: List(), pendingReplies: List() };
}

/** Whether a chat is the customer's conversation about an order, or their general one. */
export const isChatAbout = (
    chat: IChat,
    customerId: CustomerId,
    orderId: OrderId | null,
): boolean => chat.customerId === customerId && chat.orderId === orderId;

/** The customer's message already sent with a key, as a retry finds it; else undefined. */
export const messageWithKey = (chat: IChat, key: IdempotencyKey): IChatMessage | undefined =>
    chat.messages.find((message) => message.idempotencyKey === key);

/** Whether the customer has written in a chat yet, so their next message is its first. */
export const hasCustomerWritten = (chat: IChat): boolean =>
    chat.messages.some((message) => message.author === MessageAuthor.Customer);

/** The chat with a customer's message, and the reply it will get when its time comes. */
export function withCustomerMessage<TChat extends IChat>(
    chat: TChat,
    message: IChatMessage,
    reply: IPendingReply,
): TChat {
    const messages = chat.messages.push(message);
    const replies = chat.pendingReplies.push(reply);
    const pendingReplies = replies.sort(byDueTime);
    return { ...chat, messages, pendingReplies };
}

/** The earliest reply still to come in a chat; undefined when none is. */
export const nextReplyDue = (chat: IChat): Instant | undefined =>
    chat.pendingReplies.first()?.dueAt;

/** The replies whose time has come by a moment, earliest first. */
export const repliesDue = (chat: IChat, now: Instant): List<IPendingReply> =>
    chat.pendingReplies.filter((reply) => !reply.dueAt.isAfter(now));

/**
 * The chat with each reply whose time has come sent, at its due time, as a message by its
 * author, support unless told otherwise, with one of the IDs given, in turn; and those messages.
 */
export function withRepliesSent<TChat extends IChat>(
    chat: TChat,
    now: Instant,
    ids: List<MessageId>,
    author: MessageAuthor = MessageAuthor.Support,
): { readonly chat: TChat; readonly sent: List<IChatMessage> } {
    const due = repliesDue(chat, now);
    const sent = due.map((reply, index): IChatMessage => {
        const id = ids.get(index);
        return {
            id: required(id, `a message ID for reply ${index}`),
            author,
            text: reply.text,
            sentAt: reply.dueAt,
            idempotencyKey: null,
        };
    });
    const pendingReplies = chat.pendingReplies.skip(due.size);
    const messages = chat.messages.concat(sent);
    return { chat: { ...chat, messages, pendingReplies }, sent };
}

/** The chat with every reply still to come due now, as Demo's "send the reply now" does. */
export function withRepliesDueNow(chat: IChat, now: Instant): IChat {
    const pendingReplies = chat.pendingReplies.map((reply) =>
        reply.dueAt.isAfter(now) ? { ...reply, dueAt: now } : reply,
    );
    return { ...chat, pendingReplies };
}
