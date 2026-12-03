import { afterEach, describe, expect, it, vi } from 'vitest';

import { AccountFailure } from '../../application-core/account/account-failure';
import type { ISendMessageRequest } from '../../application-core/support/send-message-request';
import { ManualClock } from '../../application-core/system/time/manual-clock.testing';
import { toCustomerId } from '../../domain/account/customer-id';
import { OrderStatus } from '../../domain/orders/order-status';
import type { Conversation } from '../../domain/support/conversation';
import { toConversationId } from '../../domain/support/conversation-id';
import { toIdempotencyKey } from '../../domain/system/ids/idempotency-key';
import { MessageAuthor } from '../../domain/support/message-author';
import { SupportFailure } from '../../domain/support/support-failure';
import type { OrderId } from '../../domain/system/ids/order-id';
import { toOrderId } from '../../domain/system/ids/order-id';
import { NetworkFailure } from '../../domain/system/results/network-failure';
import type { Result } from '../../domain/system/results/result';
import { Duration } from '../../domain/system/time/duration';
import type { IndexedDbFakeBackendData } from '../system/fake-backend/indexed-db-fake-backend-data';
import { AutoReplyText } from './auto-reply-rules';
import { DEMO_SNAPSHOT, snapshotOf } from './stub-orders.testing';
import type { ITestSupport } from './support.testing';
import { arrivalsOf, signIn, testSupport } from './support.testing';

const DEMO_ORDER_ID = DEMO_SNAPSHOT.order.id;
const CUSTOMER_ID = DEMO_SNAPSHOT.order.customerId;
const SOMEONE_ELSE = toCustomerId('someone-else');
const UNKNOWN_ORDER_ID = toOrderId('unknown-order');
const FOUR_SECONDS = Duration.ofSeconds(4);
const NINE_SECONDS = Duration.ofSeconds(9);
const ONE_SECOND = Duration.ofSeconds(1);
const AN_HOUR = Duration.ofMinutes(60);
const KEY_1 = toIdempotencyKey('key-1');
const KEY_2 = toIdempotencyKey('key-2');

const OPENED: IndexedDbFakeBackendData[] = [];

/** The Support fake with the demo customer signed in. */
async function signedIn(fake = testSupport()): Promise<ITestSupport> {
    OPENED.push(fake.backend);
    await signIn(fake);
    return fake;
}

/** The value of a result that must have succeeded. */
function valueOf<T>(result: Result<T, `${string}.${string}`>): T {
    if (!result.isOk) {
        throw new Error(`Expected success, not ${result.code}.`);
    }
    return result.value;
}

/** Opens a conversation that must open. */
async function opened(
    fake: ITestSupport,
    orderId: OrderId | null = DEMO_ORDER_ID,
): Promise<Conversation> {
    const result = await fake.support.openConversation(orderId);
    return valueOf(result);
}

/** A message to send in a conversation. */
const message = (conversation: Conversation, text: string, key = KEY_1): ISendMessageRequest => ({
    conversationId: conversation.id,
    idempotencyKey: key,
    text,
});

/** The texts of a conversation's messages, as it opens now. */
async function textsOf(fake: ITestSupport, orderId = DEMO_ORDER_ID): Promise<string[]> {
    const conversation = await opened(fake, orderId);
    return conversation.messages.map((kept) => kept.text).toArray();
}

afterEach(async () => {
    const closing = OPENED.splice(0).map((backend) => backend.close());
    await Promise.all(closing);
});

describe('opening a conversation with the Support fake', () => {
    it('needs sign-in', async () => {
        const fake = testSupport();
        OPENED.push(fake.backend);

        const result = await fake.support.openConversation(null);

        expect(result).toEqual({ isOk: false, code: AccountFailure.SessionEnded });
    });

    it('starts an empty one about the order, and opens the same one again', async () => {
        const fake = await signedIn();

        const first = await opened(fake);
        const second = await opened(fake);

        expect(first.orderId).toBe(DEMO_ORDER_ID);
        expect(first.messages.size).toBe(0);
        expect(second.id).toBe(first.id);
    });

    it('keeps the general conversation apart from those about orders', async () => {
        const fake = await signedIn();

        const aboutOrder = await opened(fake);
        const general = await opened(fake, null);

        expect(general.orderId).toBeNull();
        expect(general.id).not.toBe(aboutOrder.id);
    });

    it("fails for an order that is not the customer's, as reading it does", async () => {
        const fake = await signedIn();

        const result = await fake.support.openConversation(UNKNOWN_ORDER_ID);

        expect(result).toEqual({ isOk: false, code: 'order.notFound' });
    });

    it('fails when Demo says so', async () => {
        const fake = await signedIn();
        fake.backend.failNextCall();

        const result = await fake.support.openConversation(null);

        expect(result).toEqual({ isOk: false, code: NetworkFailure.Unavailable });
    });
});

describe('sending a message to the Support fake', () => {
    it('gives it back as the backend keeps it', async () => {
        const fake = await signedIn();
        const conversation = await opened(fake);
        const request = message(conversation, '  Hello ');

        const result = await fake.support.sendMessage(request);

        const now = fake.clock.now();
        expect(result).toMatchObject({
            isOk: true,
            value: {
                author: MessageAuthor.Customer,
                text: 'Hello',
                sentAt: now,
                idempotencyKey: KEY_1,
            },
        });
    });

    it('sends it once when it is retried with the same key', async () => {
        const fake = await signedIn();
        const conversation = await opened(fake);
        const request = message(conversation, 'Hello');
        const first = await fake.support.sendMessage(request);

        const retried = await fake.support.sendMessage(request);

        const texts = await textsOf(fake);
        expect(retried).toEqual(first);
        expect(texts).toEqual(['Hello']);
    });

    it('refuses a blank message', async () => {
        const fake = await signedIn();
        const conversation = await opened(fake);
        const request = message(conversation, '   ');

        const result = await fake.support.sendMessage(request);

        expect(result).toEqual({ isOk: false, code: SupportFailure.EmptyMessage });
    });

    it('refuses a conversation that is not the customer’s', async () => {
        const fake = await signedIn();
        const conversation = await opened(fake);
        await signIn(fake, SOMEONE_ELSE);
        const request = message(conversation, 'Hello');

        const result = await fake.support.sendMessage(request);

        expect(result).toEqual({ isOk: false, code: SupportFailure.ConversationNotFound });
    });

    it('refuses an unknown conversation', async () => {
        const fake = await signedIn();
        const request = {
            conversationId: toConversationId('unknown'),
            idempotencyKey: KEY_1,
            text: 'Hello',
        };

        const result = await fake.support.sendMessage(request);

        expect(result).toEqual({ isOk: false, code: SupportFailure.ConversationNotFound });
    });

    it('needs sign-in', async () => {
        const fake = await signedIn();
        const conversation = await opened(fake);
        await fake.sessions.clearSession();
        const request = message(conversation, 'Hello');

        const result = await fake.support.sendMessage(request);

        expect(result).toEqual({ isOk: false, code: AccountFailure.SessionEnded });
    });

    it('fails when Demo says so, and sends nothing', async () => {
        const fake = await signedIn();
        const conversation = await opened(fake);
        fake.backend.failNextCall();
        const request = message(conversation, 'Hello');

        const result = await fake.support.sendMessage(request);

        const texts = await textsOf(fake);
        expect(result).toEqual({ isOk: false, code: NetworkFailure.Unavailable });
        expect(texts).toEqual([]);
    });
});

describe("the Support fake's agent", () => {
    it('greets the customer 5 seconds after their first message, not before', async () => {
        const fake = await signedIn();
        const arrivals = arrivalsOf(fake.support);
        const conversation = await opened(fake);
        const hello = message(conversation, 'Hello');
        await fake.support.sendMessage(hello);

        fake.scheduler.advanceBy(FOUR_SECONDS);
        const early = await textsOf(fake);
        fake.scheduler.advanceBy(ONE_SECOND);
        await vi.waitFor(() => {
            expect(arrivals).toHaveLength(1);
        });

        const texts = await textsOf(fake);
        expect(early).toEqual(['Hello']);
        expect(texts).toEqual(['Hello', AutoReplyText.Greeting]);
        expect(arrivals[0]).toMatchObject({
            conversationId: conversation.id,
            orderId: DEMO_ORDER_ID,
            isCatchUp: false,
            message: { author: MessageAuthor.Support, text: AutoReplyText.Greeting },
        });
    });

    it('answers a later message by its words, 10 seconds after it', async () => {
        const fake = await signedIn();
        const arrivals = arrivalsOf(fake.support);
        const onTheWay = snapshotOf('order-2', OrderStatus.OnTheWay);
        fake.orders.has(onTheWay);
        const conversation = await opened(fake, onTheWay.order.id);
        const hello = message(conversation, 'Hello');
        const where = message(conversation, 'Where is my order?', KEY_2);
        await fake.support.sendMessage(hello);
        await fake.support.sendMessage(where);

        fake.scheduler.advanceBy(NINE_SECONDS);
        await vi.waitFor(() => {
            expect(arrivals).toHaveLength(1);
        });
        fake.scheduler.advanceBy(ONE_SECOND);
        await vi.waitFor(() => {
            expect(arrivals).toHaveLength(2);
        });

        const texts = await textsOf(fake, onTheWay.order.id);
        expect(texts).toEqual([
            'Hello',
            'Where is my order?',
            AutoReplyText.Greeting,
            'Your order is on the way. It should arrive around 13:30.',
        ]);
    });

    it('sends a pending reply now when Demo asks', async () => {
        const fake = await signedIn();
        const arrivals = arrivalsOf(fake.support);
        const conversation = await opened(fake);
        const hello = message(conversation, 'Hello');
        await fake.support.sendMessage(hello);

        await fake.support.sendPendingRepliesNow();

        const now = fake.clock.now();
        expect(arrivals).toHaveLength(1);
        expect(arrivals[0]?.message.sentAt).toEqual(now);
        expect(fake.scheduler.waitingCount).toBe(0);
    });

    it('replies while the customer is signed out, telling no one', async () => {
        const fake = await signedIn();
        const arrivals = arrivalsOf(fake.support);
        const conversation = await opened(fake);
        const hello = message(conversation, 'Hello');
        await fake.support.sendMessage(hello);
        await fake.sessions.clearSession();

        await fake.support.sendPendingRepliesNow();

        await signIn(fake);
        const texts = await textsOf(fake);
        expect(arrivals).toHaveLength(0);
        expect(texts).toEqual(['Hello', AutoReplyText.Greeting]);
    });
});

describe('the Support fake across a restart', () => {
    it('keeps the conversation, and sends a reply that came due meanwhile as a catch-up', async () => {
        const first = await signedIn();
        const conversation = await opened(first);
        const hello = message(conversation, 'Hello');
        await first.support.sendMessage(hello);
        await first.backend.close();
        const later = first.clock.now().plus(AN_HOUR);
        const laterClock = new ManualClock(later);
        const restarted = testSupport(first.factory, laterClock);
        OPENED.push(restarted.backend);

        const arrivals = arrivalsOf(restarted.support);
        await vi.waitFor(() => {
            expect(arrivals).toHaveLength(1);
        });

        const texts = await textsOf(restarted);
        expect(arrivals[0]).toMatchObject({ isCatchUp: true });
        expect(texts).toEqual(['Hello', AutoReplyText.Greeting]);
    });
});

describe('the Support fake and the account', () => {
    it("forgets a deleted customer's conversations, and only theirs", async () => {
        const fake = await signedIn();
        const conversation = await opened(fake);
        const hello = message(conversation, 'Hello');
        await fake.support.sendMessage(hello);
        const isActive = await fake.support.hasActiveOrder();

        await fake.support.eraseCustomer(SOMEONE_ELSE);
        const kept = await textsOf(fake);
        await fake.support.eraseCustomer(CUSTOMER_ID);
        const erased = await opened(fake);

        expect(isActive).toBe(false);
        expect(kept).toEqual(['Hello']);
        expect(erased.id).not.toBe(conversation.id);
        expect(fake.scheduler.waitingCount).toBe(0);
    });

    it('forgets every conversation at a reset', async () => {
        const fake = await signedIn();
        const conversation = await opened(fake);

        await fake.backend.reset();
        await signIn(fake);

        const reopened = await opened(fake);
        expect(reopened.id).not.toBe(conversation.id);
    });
});
