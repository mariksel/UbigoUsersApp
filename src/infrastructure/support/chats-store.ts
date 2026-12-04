import { List } from 'immutable';

import { toCustomerId } from '../../domain/account/customer-id';
import type { IChatMessage } from '../../domain/support/chat-message';
import { toConversationId } from '../../domain/support/conversation-id';
import { toIdempotencyKey } from '../../domain/system/ids/idempotency-key';
import { MessageAuthor } from '../../domain/support/message-author';
import { toMessageId } from '../../domain/support/message-id';
import { toOrderId } from '../../domain/system/ids/order-id';
import { StorageDatabase } from '../system/fake-backend/storage-database';
import type { IStoreDefinition } from '../system/fake-backend/store-definition';
import { fromIsoTime, toIsoTime } from '../system/time/iso-time';
import type { IChat, IPendingReply } from './chat';
import type {
    IPersistedChat,
    IPersistedChatMessage,
    IPersistedPendingReply,
} from './persisted-chat';
import { CHAT_SCHEMA_VERSION, isPersistedChat } from './persisted-chat';

/**
 * The fake backend's `chats` store: each conversation with support, its messages and the fake
 * agent's pending replies. Empty at first and after a reset
 * (docs/design/data/persistence.md#data-ownership).
 */
export const CHATS_STORE: IStoreDefinition<IPersistedChat> = {
    database: StorageDatabase.FakeBackend,
    name: 'chats',
    schemaVersion: CHAT_SCHEMA_VERSION,
    seedVersion: 1,
    keyOf: (record) => record.conversationId,
    seed: () => [],
    migrations: [],
    isRecord: isPersistedChat,
};

const toPersistedMessage = (message: IChatMessage): IPersistedChatMessage => ({
    id: message.id,
    author: message.author,
    text: message.text,
    sentAt: toIsoTime(message.sentAt),
    idempotencyKey: message.idempotencyKey,
});

const toPersistedReply = (reply: IPendingReply): IPersistedPendingReply => ({
    text: reply.text,
    dueAt: toIsoTime(reply.dueAt),
});

/** A chat as it is stored. */
export function toPersistedChat(chat: IChat): IPersistedChat {
    return {
        schemaVersion: CHAT_SCHEMA_VERSION,
        conversationId: chat.conversationId,
        customerId: chat.customerId,
        orderId: chat.orderId,
        messages: chat.messages.map(toPersistedMessage).toArray(),
        pendingReplies: chat.pendingReplies.map(toPersistedReply).toArray(),
    };
}

const AUTHORS: readonly MessageAuthor[] = Object.values(MessageAuthor);

/** A stored author as the fake uses it; the stored chat's check lets only known ones in. */
const authorOf = (author: string): MessageAuthor =>
    AUTHORS.find((known) => known === author) ?? MessageAuthor.Customer;

function fromPersistedMessage(record: IPersistedChatMessage): IChatMessage {
    const key = record.idempotencyKey;
    return {
        id: toMessageId(record.id),
        author: authorOf(record.author),
        text: record.text,
        sentAt: fromIsoTime(record.sentAt),
        idempotencyKey: key === null ? null : toIdempotencyKey(key),
    };
}

const fromPersistedReply = (record: IPersistedPendingReply): IPendingReply => ({
    text: record.text,
    dueAt: fromIsoTime(record.dueAt),
});

/** A stored chat as the fake uses it. */
export function fromPersistedChat(record: IPersistedChat): IChat {
    const orderId = record.orderId;
    const messages = record.messages.map(fromPersistedMessage);
    const replies = record.pendingReplies.map(fromPersistedReply);
    return {
        conversationId: toConversationId(record.conversationId),
        customerId: toCustomerId(record.customerId),
        orderId: orderId === null ? null : toOrderId(orderId),
        messages: List(messages),
        pendingReplies: List(replies),
    };
}
