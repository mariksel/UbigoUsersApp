import type { IPersistedRecord } from '../system/fake-backend/store-definition';
import { isStoredObject } from '../system/fake-backend/stored-object';
import { isIsoTime } from '../system/time/iso-time';
import { MessageAuthor } from '../../domain/support/message-author';

/** The schema version this release writes chats at. */
export const CHAT_SCHEMA_VERSION = 1;

/** A message as a stored chat holds it. */
export interface IPersistedChatMessage {
    /** The message's ID. */
    readonly id: string;
    /** `customer` or `support`. */
    readonly author: string;
    /** What it says. */
    readonly text: string;
    /** When the backend had it, as ISO-8601 UTC. */
    readonly sentAt: string;
    /** The key the customer sent it with; null for support's. */
    readonly idempotencyKey: string | null;
}

/** A reply still to come, as a stored chat holds it. */
export interface IPersistedPendingReply {
    /** What it will say. */
    readonly text: string;
    /** When it is sent, as ISO-8601 UTC. */
    readonly dueAt: string;
}

/**
 * A conversation with support as the fake backend stores it, in the `chats` store, keyed by its
 * ID, with the fake agent's pending replies (docs/design/data/persistence.md#data-ownership).
 */
export interface IPersistedChat extends IPersistedRecord {
    /** The conversation's ID, which is the record's key. */
    readonly conversationId: string;
    /** The customer it belongs to. */
    readonly customerId: string;
    /** The order it is about; null for a general conversation. */
    readonly orderId: string | null;
    /** Its messages, oldest first. */
    readonly messages: readonly IPersistedChatMessage[];
    /** The fake agent's replies still to come, earliest first. */
    readonly pendingReplies: readonly IPersistedPendingReply[];
}

const AUTHORS: readonly unknown[] = Object.values(MessageAuthor);

function isPersistedMessage(value: unknown): value is IPersistedChatMessage {
    return (
        isStoredObject(value) &&
        typeof value['id'] === 'string' &&
        AUTHORS.includes(value['author']) &&
        typeof value['text'] === 'string' &&
        isIsoTime(value['sentAt']) &&
        (value['idempotencyKey'] === null || typeof value['idempotencyKey'] === 'string')
    );
}

function isPersistedReply(value: unknown): value is IPersistedPendingReply {
    return isStoredObject(value) && typeof value['text'] === 'string' && isIsoTime(value['dueAt']);
}

const isListOf = <T>(value: unknown, isItem: (item: unknown) => item is T): value is T[] =>
    Array.isArray(value) && value.every(isItem);

/** Whether a stored value is a chat of this release's schema version. */
export function isPersistedChat(value: unknown): value is IPersistedChat {
    return (
        isStoredObject(value) &&
        value['schemaVersion'] === CHAT_SCHEMA_VERSION &&
        typeof value['conversationId'] === 'string' &&
        typeof value['customerId'] === 'string' &&
        (value['orderId'] === null || typeof value['orderId'] === 'string') &&
        isListOf(value['messages'], isPersistedMessage) &&
        isListOf(value['pendingReplies'], isPersistedReply)
    );
}
