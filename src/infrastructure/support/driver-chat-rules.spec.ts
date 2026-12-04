import { List } from 'immutable';
import { describe, expect, it } from 'vitest';

import { MANUAL_CLOCK_START } from '../../application-core/system/time/manual-clock.testing';
import { toCustomerId } from '../../domain/account/customer-id';
import type { IChatMessage } from '../../domain/support/chat-message';
import { toConversationId } from '../../domain/support/conversation-id';
import { MessageAuthor } from '../../domain/support/message-author';
import type { MessageId } from '../../domain/support/message-id';
import { toMessageId } from '../../domain/support/message-id';
import { deepFrozen } from '../../domain/system/classes/deep-freeze.testing';
import { toIdempotencyKey } from '../../domain/system/ids/idempotency-key';
import { toOrderId } from '../../domain/system/ids/order-id';
import { Duration } from '../../domain/system/time/duration';
import type { Instant } from '../../domain/system/time/instant';
import { newChat } from './chat-rules';
import type { IDriverRoute } from './driver-assignments';
import {
    DriverLine,
    nextOnRoute,
    scriptedMessageId,
    withChatMessage,
    withCustomerDriverMessage,
    withDriverMessagesDue,
} from './driver-chat-rules';

const CONVERSATION_ID = toConversationId('chat-1');
const CUSTOMER_ID = toCustomerId('customer-1');
const ORDER_ID = toOrderId('order-1');
const EMPTY = newChat(CONVERSATION_ID, CUSTOMER_ID, ORDER_ID);
const CHAT = deepFrozen(EMPTY);

/** A message sent some seconds after the manual clock's start. */
function message(id: string, seconds: number, key: string | null = null): IChatMessage {
    const after = Duration.ofSeconds(seconds);
    return {
        id: toMessageId(id),
        author: key === null ? MessageAuthor.Driver : MessageAuthor.Customer,
        text: id,
        sentAt: MANUAL_CLOCK_START.plus(after),
        idempotencyKey: key === null ? null : toIdempotencyKey(key),
    };
}

describe('the chat with the driver', () => {
    it('keeps its messages oldest first, whatever order they come in', () => {
        const later = message('later', 20);
        const earlier = message('earlier', 10, 'key-1');
        const withLater = withChatMessage(CHAT, later);

        const chat = withChatMessage(withLater, earlier);

        const ids = chat.messages.map((kept) => kept.id).toArray();
        expect(ids).toEqual(['earlier', 'later']);
    });

    it('adds a customer message with a key it already has once', () => {
        const first = message('m-1', 10, 'key-1');
        const retried = message('m-2', 20, 'key-1');
        const once = withChatMessage(CHAT, first);

        const chat = withChatMessage(once, retried);

        expect(chat).toBe(once);
    });

    it('adds a message with an ID it already has once', () => {
        const driver = message('m-1', 10);
        const once = withChatMessage(CHAT, driver);

        const chat = withChatMessage(once, driver);

        expect(chat).toBe(once);
    });
});

/** The manual clock's start, and some minutes later. */
function minutesIn(minutes: number): Instant {
    const after = Duration.ofMinutes(minutes);
    return MANUAL_CLOCK_START.plus(after);
}

/** A route: assigned at the start, picking up 10 minutes later, arriving 15 after that. */
const ROUTE: IDriverRoute = {
    orderId: ORDER_ID,
    assignedAt: MANUAL_CLOCK_START,
    firstPickUpAt: minutesIn(10),
    arrivesAt: minutesIn(25),
    endedUndeliveredAt: undefined,
};
const NO_IDS = List<MessageId>();
const AN_HOUR_IN = minutesIn(60);

describe("the fake driver's script (U206)", () => {
    it('answers a customer message once for its key, 20 seconds after it', () => {
        const hello = message('hello', 0, 'key-1');
        const once = withCustomerDriverMessage(CHAT, hello);

        const twice = withCustomerDriverMessage(once, hello);

        const replies = twice.pendingReplies.toArray();
        const twentySeconds = Duration.ofSeconds(20);
        const dueAt = MANUAL_CLOCK_START.plus(twentySeconds);
        expect(replies).toEqual([{ text: DriverLine.Noted, dueAt }]);
    });

    it('sends its lines as they come due, in time order, with IDs the same each time', () => {
        const { chat, sent } = withDriverMessagesDue(CHAT, ROUTE, AN_HOUR_IN, NO_IDS);

        const texts = sent.map((kept) => kept.text).toArray();
        const ids = chat.messages.map((kept) => kept.id).toArray();
        const onMyWay = scriptedMessageId(CONVERSATION_ID, 'on-my-way');
        const outside = scriptedMessageId(CONVERSATION_ID, 'outside');
        expect(texts).toEqual([DriverLine.OnMyWay, DriverLine.Outside]);
        expect(ids).toEqual([onMyWay, outside]);
    });

    it('sends only replies for a chat with no route', () => {
        const { sent } = withDriverMessagesDue(CHAT, undefined, AN_HOUR_IN, NO_IDS);

        expect(sent.size).toBe(0);
    });

    it.each<[string, number, Instant | undefined]>([
        ['the first pick-up, once assigned', 0, minutesIn(10)],
        ['the arrival, once picked up', 10, minutesIn(25)],
        ['nothing, once arrived', 25, undefined],
    ])('next needs %s', (_case, minutes, expected) => {
        const now = minutesIn(minutes);

        const next = nextOnRoute(ROUTE, now);

        expect(next).toEqual(expected);
    });
});
