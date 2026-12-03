import { List } from 'immutable';
import { describe, expect, it } from 'vitest';

import { deepFrozen } from '../system/classes/deep-freeze.testing';
import { toOrderId } from '../system/ids/order-id';
import { Instant } from '../system/time/instant';
import type { IChatMessage } from './chat-message';
import { Conversation } from './conversation';
import { toConversationId } from './conversation-id';
import { toIdempotencyKey } from '../system/ids/idempotency-key';
import { MessageAuthor } from './message-author';
import { MessageDelivery } from './message-delivery';
import { toMessageId } from './message-id';
import type { IOutgoingMessage } from './outgoing-message';
import { checkMessageText } from './message-text';
import { SupportFailure } from './support-failure';

const CONVERSATION_ID = toConversationId('conversation-1');
const ORDER_ID = toOrderId('order-1');
const KEY = toIdempotencyKey('key-1');
const OTHER_KEY = toIdempotencyKey('key-2');
const AT_1 = Instant.ofEpochMilliseconds(1000);
const AT_2 = Instant.ofEpochMilliseconds(2000);
const AT_30 = Instant.ofEpochMilliseconds(30_000);

/** A message the backend has, sent some seconds in. */
function message(
    id: string,
    author: MessageAuthor,
    seconds: number,
    key: string | null = null,
): IChatMessage {
    const sentAt = Instant.ofEpochMilliseconds(seconds * 1000);
    const idempotencyKey = key === null ? null : toIdempotencyKey(key);
    return deepFrozen({
        id: toMessageId(id),
        author,
        text: `Text of ${id}`,
        sentAt,
        idempotencyKey,
    });
}

const empty = (): Conversation => Conversation.createNew(CONVERSATION_ID, ORDER_ID);

/** A conversation with one customer's message sending. */
const sendingHello = (): Conversation => empty().withSending(KEY, 'Hello', AT_1);

describe("a message's text", () => {
    it('is sent trimmed', () => {
        const result = checkMessageText('  Where is my order? ');

        expect(result).toEqual({ isOk: true, value: 'Where is my order?' });
    });

    it.each(['', '   ', '\n'])('is refused when blank: %j', (text) => {
        const result = checkMessageText(text);

        expect(result).toEqual({ isOk: false, code: SupportFailure.EmptyMessage });
    });
});

describe('a new conversation', () => {
    it('is about its order, with no messages, and waits for nothing', () => {
        const conversation = empty();

        const lines = conversation.lines().toArray();
        const isAwaiting = conversation.isAwaitingReply();

        expect(conversation.orderId).toBe(ORDER_ID);
        expect(lines).toHaveLength(0);
        expect(isAwaiting).toBe(false);
    });

    it('can be general', () => {
        const conversation = Conversation.createNew(CONVERSATION_ID, null);

        expect(conversation.orderId).toBeNull();
    });
});

describe("a customer's message in a conversation", () => {
    it('shows as sending once written, awaiting a reply', () => {
        const conversation = sendingHello();

        const lines = conversation.lines().toArray();
        const isAwaiting = conversation.isAwaitingReply();

        expect(lines).toEqual([
            {
                key: KEY,
                author: MessageAuthor.Customer,
                text: 'Hello',
                at: AT_1,
                delivery: MessageDelivery.Sending,
            },
        ]);
        expect(isAwaiting).toBe(true);
    });

    it('shows as failed when it did not reach the backend', () => {
        const sending = sendingHello();

        const failed = sending.withFailed(KEY);

        const deliveries = failed
            .lines()
            .map((line) => line.delivery)
            .toArray();
        expect(deliveries).toEqual([MessageDelivery.Failed]);
    });

    it('shows as sending again when retried, still once and from when it was written', () => {
        const failed = sendingHello().withFailed(KEY);

        const retried = failed.withSending(KEY, 'Hello', AT_2);

        const lines = retried.lines().toArray();
        expect(lines).toMatchObject([{ delivery: MessageDelivery.Sending, at: AT_1 }]);
    });

    it('shows as sent once the backend has it, leaving the outbox', () => {
        const sending = sendingHello();
        const sent = message('m-1', MessageAuthor.Customer, 2, KEY);

        const conversation = sending.withMessage(sent);

        const lines = conversation.lines().toArray();
        expect(conversation.outbox.size).toBe(0);
        expect(lines).toEqual([
            {
                key: 'm-1',
                author: MessageAuthor.Customer,
                text: 'Text of m-1',
                at: AT_2,
                delivery: MessageDelivery.Sent,
            },
        ]);
    });

    it('leaves a failed key unknown to it alone', () => {
        const sending = sendingHello();

        const unchanged = sending.withFailed(OTHER_KEY);

        expect(unchanged).toBe(sending);
    });
});

describe("support's messages in a conversation", () => {
    it('are kept oldest first, whatever order they arrive in', () => {
        const later = message('m-2', MessageAuthor.Support, 20);
        const earlier = message('m-1', MessageAuthor.Customer, 10, 'key-1');

        const conversation = empty().withMessage(later).withMessage(earlier);

        const ids = conversation.messages.map((kept) => kept.id).toArray();
        expect(ids).toEqual(['m-1', 'm-2']);
    });

    it('are kept once when one arrives again', () => {
        const reply = message('m-1', MessageAuthor.Support, 10);
        const once = empty().withMessage(reply);

        const twice = once.withMessage(reply);

        expect(twice.messages.size).toBe(1);
    });

    it('end the wait for a reply', () => {
        const asked = message('m-1', MessageAuthor.Customer, 10, 'key-1');
        const reply = message('m-2', MessageAuthor.Support, 20);

        const answered = empty().withMessage(asked).withMessage(reply);

        const isAwaiting = answered.isAwaitingReply();
        expect(isAwaiting).toBe(false);
    });

    it('come before messages still sending', () => {
        const reply = message('m-1', MessageAuthor.Support, 40);
        const answered = empty().withMessage(reply);

        const sending = answered.withSending(OTHER_KEY, 'Thanks', AT_30);

        const keys = sending
            .lines()
            .map((line) => line.key)
            .toArray();
        expect(keys).toEqual(['m-1', OTHER_KEY]);
    });
});

describe('a conversation rebuilt from its fields', () => {
    it('keeps them', () => {
        const reply = message('m-1', MessageAuthor.Support, 1);
        const messages = List([reply]);
        const outbox = List<IOutgoingMessage>();
        const fields = { id: CONVERSATION_ID, orderId: null, messages, outbox };

        const conversation = Conversation.create(fields);

        expect(conversation).toMatchObject(fields);
    });

    it('is refused with messages out of order', () => {
        const later = message('m-2', MessageAuthor.Support, 20);
        const earlier = message('m-1', MessageAuthor.Support, 10);
        const messages = List([later, earlier]);
        const outbox = List<IOutgoingMessage>();

        const making = (): Conversation =>
            Conversation.create({ id: CONVERSATION_ID, orderId: null, messages, outbox });

        expect(making).toThrow(RangeError);
    });

    it('is refused with a sent message in the outbox', () => {
        const outgoing = {
            idempotencyKey: KEY,
            text: 'Hello',
            writtenAt: AT_1,
            delivery: MessageDelivery.Sent,
        };
        const outbox = List([outgoing]);
        const messages = List<IChatMessage>();

        const making = (): Conversation =>
            Conversation.create({ id: CONVERSATION_ID, orderId: null, messages, outbox });

        expect(making).toThrow(RangeError);
    });
});
