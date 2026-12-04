import { afterEach, describe, expect, it } from 'vitest';

import { AccountFailure } from '../../application-core/account/account-failure';
import type { ISendMessageRequest } from '../../application-core/support/send-message-request';
import { toCustomerId } from '../../domain/account/customer-id';
import { OrderStatus } from '../../domain/orders/order-status';
import type { Conversation } from '../../domain/support/conversation';
import { toConversationId } from '../../domain/support/conversation-id';
import { MessageAuthor } from '../../domain/support/message-author';
import { SupportFailure } from '../../domain/support/support-failure';
import { toIdempotencyKey } from '../../domain/system/ids/idempotency-key';
import type { OrderId } from '../../domain/system/ids/order-id';
import { toOrderId } from '../../domain/system/ids/order-id';
import { NetworkFailure } from '../../domain/system/results/network-failure';
import type { Result } from '../../domain/system/results/result';
import { Duration } from '../../domain/system/time/duration';
import type { Instant } from '../../domain/system/time/instant';
import { MANUAL_CLOCK_START } from '../../application-core/system/time/manual-clock.testing';
import type { IndexedDbFakeBackendData } from '../system/fake-backend/indexed-db-fake-backend-data';
import type { IDriverRoute } from './driver-assignments';
import { DriverLine } from './driver-chat-rules';
import { DRIVER_CHATS_STORE } from './driver-chats-store';
import type { ITestDriverChat } from './driver-chat.testing';
import { ON_THE_WAY, PREPARING, driverArrivalsOf, testDriverChat } from './driver-chat.testing';
import { DEMO_SNAPSHOT, snapshotOf } from './stub-orders.testing';
import { signIn } from './support.testing';

const ON_THE_WAY_ID = ON_THE_WAY.order.id;
const CUSTOMER_ID = ON_THE_WAY.order.customerId;
const SOMEONE_ELSE = toCustomerId('someone-else');
const NO_ONE = toCustomerId('no-one');
const KEY_1 = toIdempotencyKey('key-1');
const KEY_2 = toIdempotencyKey('key-2');

const OPENED: IndexedDbFakeBackendData[] = [];

/** The driver chat fake with the demo customer signed in. */
async function signedIn(fake = testDriverChat()): Promise<ITestDriverChat> {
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

/** Opens the driver conversation of an order whose driver must be assigned. */
async function opened(fake: ITestDriverChat, orderId = ON_THE_WAY_ID): Promise<Conversation> {
    const result = await fake.driverChat.openDriverConversation(orderId);
    return valueOf(result).conversation;
}

/** A message to send in a conversation. */
const message = (conversation: Conversation, text: string, key = KEY_1): ISendMessageRequest => ({
    conversationId: conversation.id,
    idempotencyKey: key,
    text,
});

/** The texts of the driver conversation's messages, as it opens now. */
async function textsOf(
    fake: ITestDriverChat,
    orderId: OrderId = ON_THE_WAY_ID,
): Promise<string[]> {
    const conversation = await opened(fake, orderId);
    return conversation.messages.map((kept) => kept.text).toArray();
}

/** The order on its way, delivered at the manual clock's start. */
const DELIVERED = snapshotOf(ON_THE_WAY_ID, OrderStatus.Delivered);

/** The order on its way, cancelled at the manual clock's start. */
const CANCELLED = snapshotOf(ON_THE_WAY_ID, OrderStatus.Cancelled);

const AN_HOUR = Duration.ofMinutes(60);
const FIVE_MINUTES = Duration.ofMinutes(5);
const TEN_MINUTES = Duration.ofMinutes(10);
const ELEVEN_MINUTES = Duration.ofMinutes(11);
const FIFTEEN_MINUTES = Duration.ofMinutes(15);
const TWENTY_FIVE_MINUTES = Duration.ofMinutes(25);
const ONE_SECOND = Duration.ofSeconds(1);
const NINETEEN_SECONDS = Duration.ofSeconds(19);

/**
 * Lets the fake finish what a wake-up started: erasing no one's chats waits, in turn, for what
 * came before it.
 */
async function settled(fake: ITestDriverChat): Promise<void> {
    await fake.driverChat.eraseCustomer(NO_ONE);
}
const ONE_MILLISECOND = Duration.ofMilliseconds(1);
const JUST_OVER_AN_HOUR = AN_HOUR.plus(ONE_MILLISECOND);

afterEach(async () => {
    const closing = OPENED.splice(0).map((backend) => backend.close());
    await Promise.all(closing);
});

describe('opening the chat with the driver', () => {
    it('starts an empty one about the order on its way, and opens the same one again', async () => {
        const fake = await signedIn();

        const first = await opened(fake);
        const second = await opened(fake);

        expect(first.orderId).toBe(ON_THE_WAY_ID);
        expect(first.messages.size).toBe(0);
        expect(second.id).toBe(first.id);
    });

    it.each([
        ['being prepared', PREPARING.order.id],
        ['delivered before the fake knew of it', DEMO_SNAPSHOT.order.id],
    ])('is refused for an order %s with no driver assigned', async (_status, orderId) => {
        const fake = await signedIn();

        const result = await fake.driverChat.openDriverConversation(orderId);

        expect(result).toEqual({ isOk: false, code: SupportFailure.DriverNotAssigned });
    });

    it('is refused before the driver is assigned, and opens for writing once they are', async () => {
        const fake = await signedIn();
        const assignedAt = fake.clock.now().plus(AN_HOUR);
        fake.assignments.has(PREPARING.order.id, assignedAt);
        const before = await fake.driverChat.openDriverConversation(PREPARING.order.id);
        fake.clock.advanceBy(AN_HOUR);

        const after = await fake.driverChat.openDriverConversation(PREPARING.order.id);

        expect(before).toEqual({ isOk: false, code: SupportFailure.DriverNotAssigned });
        expect(valueOf(after).isWritable).toBe(true);
    });

    it('opens for writing until 1 hour after delivery, and for reading after', async () => {
        const fake = await signedIn();
        fake.orders.has(DELIVERED);
        fake.clock.advanceBy(AN_HOUR);
        const within = await fake.driverChat.openDriverConversation(ON_THE_WAY_ID);
        fake.clock.advanceBy(ONE_MILLISECOND);

        const after = await fake.driverChat.openDriverConversation(ON_THE_WAY_ID);

        expect(valueOf(within).isWritable).toBe(true);
        expect(valueOf(after).isWritable).toBe(false);
    });

    it('opens for reading only once the order was cancelled', async () => {
        const fake = await signedIn();
        fake.orders.has(CANCELLED);

        const result = await fake.driverChat.openDriverConversation(ON_THE_WAY_ID);

        expect(valueOf(result).isWritable).toBe(false);
    });

    it('opens for no one when the order ended before a driver was assigned', async () => {
        const fake = await signedIn();
        const assignedAt = fake.clock.now().plus(ONE_MILLISECOND);
        fake.assignments.has(ON_THE_WAY_ID, assignedAt);
        fake.orders.has(CANCELLED);
        fake.clock.advanceBy(AN_HOUR);

        const result = await fake.driverChat.openDriverConversation(ON_THE_WAY_ID);

        expect(result).toEqual({ isOk: false, code: SupportFailure.DriverNotAssigned });
    });

    it("fails for an order that is not the customer's, as reading it does", async () => {
        const fake = await signedIn();
        const unknown = toOrderId('unknown');

        const result = await fake.driverChat.openDriverConversation(unknown);

        expect(result).toEqual({ isOk: false, code: 'order.notFound' });
    });

    it('needs sign-in', async () => {
        const fake = testDriverChat();
        OPENED.push(fake.backend);

        const result = await fake.driverChat.openDriverConversation(ON_THE_WAY_ID);

        expect(result).toEqual({ isOk: false, code: AccountFailure.SessionEnded });
    });

    it('fails when Demo says so', async () => {
        const fake = await signedIn();
        fake.backend.failNextCall();

        const result = await fake.driverChat.openDriverConversation(ON_THE_WAY_ID);

        expect(result).toEqual({ isOk: false, code: NetworkFailure.Unavailable });
    });

    it("keeps its conversation apart from support's about the same order", async () => {
        const fake = await signedIn();
        const withDriver = await opened(fake);
        const supportResult = await fake.support.openConversation(ON_THE_WAY_ID);
        const withSupport = valueOf(supportResult);
        const toSupport = message(withDriver, 'Hello');
        const toDriver = message(withSupport, 'Hello');

        const sentToSupport = await fake.support.sendMessage(toSupport);
        const sentToDriver = await fake.driverChat.sendDriverMessage(toDriver);

        expect(withSupport.id).not.toBe(withDriver.id);
        expect(sentToSupport).toEqual({ isOk: false, code: SupportFailure.ConversationNotFound });
        expect(sentToDriver).toEqual({ isOk: false, code: SupportFailure.ConversationNotFound });
    });
});

describe('sending a message to the driver', () => {
    it('gives it back as the backend keeps it', async () => {
        const fake = await signedIn();
        const conversation = await opened(fake);
        const request = message(conversation, '  On the third floor ');

        const result = await fake.driverChat.sendDriverMessage(request);

        expect(result).toMatchObject({
            isOk: true,
            value: {
                author: MessageAuthor.Customer,
                text: 'On the third floor',
                sentAt: fake.clock.now(),
                idempotencyKey: KEY_1,
            },
        });
    });

    it('adds it once when it is sent twice with one key', async () => {
        const fake = await signedIn();
        const conversation = await opened(fake);
        const request = message(conversation, 'Hello');
        const first = await fake.driverChat.sendDriverMessage(request);

        const retried = await fake.driverChat.sendDriverMessage(request);

        const texts = await textsOf(fake);
        expect(retried).toEqual(first);
        expect(texts).toEqual(['Hello']);
    });

    it('keeps messages sent with different keys, oldest first', async () => {
        const fake = await signedIn();
        const conversation = await opened(fake);
        const hello = message(conversation, 'Hello');
        const ring = message(conversation, 'Ring twice', KEY_2);
        await fake.driverChat.sendDriverMessage(hello);

        await fake.driverChat.sendDriverMessage(ring);

        const texts = await textsOf(fake);
        expect(texts).toEqual(['Hello', 'Ring twice']);
    });

    it.each([
        ['at delivery, once the order is no longer on its way', Duration.none],
        ['exactly 1 hour after delivery', AN_HOUR],
    ])('is taken %s (U225)', async (_moment, sinceDelivery) => {
        const fake = await signedIn();
        const conversation = await opened(fake);
        fake.orders.has(DELIVERED);
        fake.clock.advanceBy(sinceDelivery);
        const request = message(conversation, 'Thanks');

        const result = await fake.driverChat.sendDriverMessage(request);

        expect(result.isOk).toBe(true);
    });

    it('is refused 1 ms after the hour past delivery, and the chat is kept (U225)', async () => {
        const fake = await signedIn();
        const conversation = await opened(fake);
        const hello = message(conversation, 'Hello');
        await fake.driverChat.sendDriverMessage(hello);
        fake.orders.has(DELIVERED);
        fake.clock.advanceBy(JUST_OVER_AN_HOUR);
        const late = message(conversation, 'Thanks', KEY_2);

        const result = await fake.driverChat.sendDriverMessage(late);

        const texts = await textsOf(fake);
        expect(result).toEqual({ isOk: false, code: SupportFailure.DriverChatClosed });
        expect(texts).toEqual(['Hello', DriverLine.Noted]);
    });

    it('gives a message already sent on a retry, even once writing ended', async () => {
        const fake = await signedIn();
        const conversation = await opened(fake);
        const request = message(conversation, 'Hello');
        const first = await fake.driverChat.sendDriverMessage(request);
        fake.orders.has(DELIVERED);
        fake.clock.advanceBy(JUST_OVER_AN_HOUR);

        const retried = await fake.driverChat.sendDriverMessage(request);

        expect(retried).toEqual(first);
    });

    it('passes on a failure to read the order', async () => {
        const fake = await signedIn();
        const conversation = await opened(fake);
        fake.orders.failsFor(ON_THE_WAY_ID, 'order.notFound');

        const request = message(conversation, 'Hello');

        const result = await fake.driverChat.sendDriverMessage(request);

        expect(result).toEqual({ isOk: false, code: 'order.notFound' });
    });

    it('refuses a blank message', async () => {
        const fake = await signedIn();
        const conversation = await opened(fake);

        const request = message(conversation, '  ');

        const result = await fake.driverChat.sendDriverMessage(request);

        expect(result).toEqual({ isOk: false, code: SupportFailure.EmptyMessage });
    });

    it("refuses a conversation that is not the customer's", async () => {
        const fake = await signedIn();
        const conversation = await opened(fake);
        await signIn(fake, SOMEONE_ELSE);

        const request = message(conversation, 'Hello');

        const result = await fake.driverChat.sendDriverMessage(request);

        expect(result).toEqual({ isOk: false, code: SupportFailure.ConversationNotFound });
    });

    it('refuses an unknown conversation', async () => {
        const fake = await signedIn();
        const request = {
            conversationId: toConversationId('unknown'),
            idempotencyKey: KEY_1,
            text: 'Hello',
        };

        const result = await fake.driverChat.sendDriverMessage(request);

        expect(result).toEqual({ isOk: false, code: SupportFailure.ConversationNotFound });
    });

    it('needs sign-in', async () => {
        const fake = await signedIn();
        const conversation = await opened(fake);
        await fake.sessions.clearSession();

        const request = message(conversation, 'Hello');

        const result = await fake.driverChat.sendDriverMessage(request);

        expect(result).toEqual({ isOk: false, code: AccountFailure.SessionEnded });
    });

    it('fails when Demo says so, and sends nothing', async () => {
        const fake = await signedIn();
        const conversation = await opened(fake);
        fake.backend.failNextCall();

        const request = message(conversation, 'Hello');

        const result = await fake.driverChat.sendDriverMessage(request);

        const texts = await textsOf(fake);
        expect(result).toEqual({ isOk: false, code: NetworkFailure.Unavailable });
        expect(texts).toEqual([]);
    });

    it('keeps the messages across a restart', async () => {
        const fake = await signedIn();
        const conversation = await opened(fake);
        const hello = message(conversation, 'Hello');
        await fake.driverChat.sendDriverMessage(hello);
        await fake.backend.close();

        const again = testDriverChat(fake.factory);
        const restarted = await signedIn(again);

        const texts = await textsOf(restarted);
        expect(texts).toEqual(['Hello']);
    });
});

describe("the driver chat fake's hook for Demo", () => {
    it('adds the driver’s message and tells the watchers at once', async () => {
        const fake = await signedIn();
        const arrivals = driverArrivalsOf(fake.driverChat);
        const conversation = await opened(fake);

        const result = await fake.driverChat.addDriverMessage(ON_THE_WAY_ID, ' Downstairs ');

        const texts = await textsOf(fake);
        expect(result).toMatchObject({
            isOk: true,
            value: { author: MessageAuthor.Driver, text: 'Downstairs', idempotencyKey: null },
        });
        expect(texts).toEqual(['Downstairs']);
        expect(arrivals).toEqual([
            {
                conversationId: conversation.id,
                orderId: ON_THE_WAY_ID,
                message: valueOf(result),
                isCatchUp: false,
            },
        ]);
    });

    it('stops telling a watcher that stopped', async () => {
        const fake = await signedIn();
        const arrivals: unknown[] = [];
        const watching = fake.driverChat.watchDriverMessages((arrival) => {
            arrivals.push(arrival);
        });
        watching.stop();

        await fake.driverChat.addDriverMessage(ON_THE_WAY_ID, 'Downstairs');

        expect(arrivals).toEqual([]);
    });

    it('is refused before a driver is assigned', async () => {
        const fake = await signedIn();

        const result = await fake.driverChat.addDriverMessage(PREPARING.order.id, 'Hello');

        expect(result).toEqual({ isOk: false, code: SupportFailure.DriverNotAssigned });
    });

    it('is refused once writing ended', async () => {
        const fake = await signedIn();
        fake.orders.has(CANCELLED);

        const result = await fake.driverChat.addDriverMessage(ON_THE_WAY_ID, 'Hello');

        expect(result).toEqual({ isOk: false, code: SupportFailure.DriverChatClosed });
    });

    it('refuses a blank message', async () => {
        const fake = await signedIn();

        const result = await fake.driverChat.addDriverMessage(ON_THE_WAY_ID, ' ');

        expect(result).toEqual({ isOk: false, code: SupportFailure.EmptyMessage });
    });

    it('passes on a failure to read the order', async () => {
        const fake = await signedIn();
        const unknown = toOrderId('unknown');

        const result = await fake.driverChat.addDriverMessage(unknown, 'Hello');

        expect(result).toEqual({ isOk: false, code: 'order.notFound' });
    });
});

describe('the fake driver (U206)', () => {
    /** A route for the order on its way: assigned now, at the restaurant in 10, home in 25. */
    function route(endedUndeliveredAt?: Instant): IDriverRoute {
        return {
            orderId: ON_THE_WAY_ID,
            assignedAt: MANUAL_CLOCK_START,
            firstPickUpAt: MANUAL_CLOCK_START.plus(TEN_MINUTES),
            arrivesAt: MANUAL_CLOCK_START.plus(TWENTY_FIVE_MINUTES),
            endedUndeliveredAt,
        };
    }

    /** The driver chat fake, signed in, the order on its way following its route. */
    async function onRoute(ended?: Instant): Promise<ITestDriverChat> {
        const fake = await signedIn();
        const followed = route(ended);
        fake.assignments.follows(followed);
        return fake;
    }

    it('writes On my way at the first pick-up and I am outside on arrival', async () => {
        const fake = await onRoute();
        const arrivals = driverArrivalsOf(fake.driverChat);
        await opened(fake);

        fake.scheduler.advanceBy(TEN_MINUTES);
        await settled(fake);
        fake.scheduler.advanceBy(FIFTEEN_MINUTES);
        await settled(fake);

        const texts = await textsOf(fake);
        const told = arrivals.map((arrival) => [arrival.message.text, arrival.isCatchUp]);
        expect(texts).toEqual([DriverLine.OnMyWay, DriverLine.Outside]);
        expect(told).toEqual([
            [DriverLine.OnMyWay, false],
            [DriverLine.Outside, false],
        ]);
    });

    it('starts the chat when the driver is assigned, before the customer opens it', async () => {
        const fake = await onRoute();
        const arrivals = driverArrivalsOf(fake.driverChat);
        await settled(fake);

        fake.scheduler.advanceBy(TEN_MINUTES);
        await settled(fake);

        const [arrival] = arrivals;
        const conversation = await opened(fake);
        expect(arrival?.message.text).toBe(DriverLine.OnMyWay);
        expect(arrival?.conversationId).toBe(conversation.id);
    });

    it('has written its lines when the app was closed meanwhile, each once', async () => {
        const fake = await onRoute();
        fake.clock.advanceBy(AN_HOUR);

        const first = await textsOf(fake);
        const again = await textsOf(fake);

        expect(first).toEqual([DriverLine.OnMyWay, DriverLine.Outside]);
        expect(again).toEqual(first);
    });

    it('tells a watcher of lines written before it watched as catch-up', async () => {
        const fake = await onRoute();
        fake.clock.advanceBy(ELEVEN_MINUTES);
        const arrivals = driverArrivalsOf(fake.driverChat);

        await settled(fake);

        const told = arrivals.map((arrival) => arrival.isCatchUp);
        expect(told).toEqual([true]);
    });

    it('writes nothing after the order was cancelled', async () => {
        const cancelledAt = MANUAL_CLOCK_START.plus(FIVE_MINUTES);
        const fake = await onRoute(cancelledAt);
        fake.clock.advanceBy(AN_HOUR);

        const texts = await textsOf(fake);

        expect(texts).toEqual([]);
    });

    it('answers OK, noted 20 seconds after each customer message', async () => {
        const fake = await signedIn();
        const conversation = await opened(fake);
        const arrivals = driverArrivalsOf(fake.driverChat);
        const ringTwice = message(conversation, 'Ring twice');
        await fake.driverChat.sendDriverMessage(ringTwice);

        fake.scheduler.advanceBy(NINETEEN_SECONDS);
        await settled(fake);
        const before = await textsOf(fake);
        fake.scheduler.advanceBy(ONE_SECOND);
        await settled(fake);

        const after = await textsOf(fake);
        expect(before).toEqual(['Ring twice']);
        expect(after).toEqual(['Ring twice', DriverLine.Noted]);
        const authors = arrivals.map((arrival) => arrival.message.author);
        expect(authors).toEqual([MessageAuthor.Driver]);
    });

    it('answers a message sent twice with one key once', async () => {
        const fake = await signedIn();
        const conversation = await opened(fake);
        const hello = message(conversation, 'Hello');
        await fake.driverChat.sendDriverMessage(hello);
        await fake.driverChat.sendDriverMessage(hello);

        fake.clock.advanceBy(AN_HOUR);

        const texts = await textsOf(fake);
        expect(texts).toEqual(['Hello', DriverLine.Noted]);
    });

    it('stops waking when the customer signs out', async () => {
        const fake = await onRoute();
        await opened(fake);
        await fake.sessions.clearSession();

        fake.scheduler.advanceBy(TEN_MINUTES);
        await settled(fake);

        expect(fake.scheduler.waitingCount).toBe(0);
    });

    it('stops waking on a reset', async () => {
        const fake = await onRoute();
        await opened(fake);

        await fake.backend.reset();

        expect(fake.scheduler.waitingCount).toBe(0);
    });
});

describe("the driver chat fake's storage", () => {
    it("erases a deleted customer's conversations only", async () => {
        const fake = await signedIn();
        await opened(fake);
        await signIn(fake, SOMEONE_ELSE);
        await opened(fake);
        const store = fake.backend.store(DRIVER_CHATS_STORE);

        await fake.driverChat.eraseCustomer(CUSTOMER_ID);

        const records = await store.getAll();
        const owners = records.map((record) => record.customerId);
        expect(owners).toEqual([SOMEONE_ELSE]);
    });

    it('never stops an account being deleted', async () => {
        const fake = await signedIn();

        const isActive = await fake.driverChat.hasActiveOrder();

        expect(isActive).toBe(false);
    });

    it('empties on a reset', async () => {
        const fake = await signedIn();
        await opened(fake);

        await fake.backend.reset();

        const records = await fake.backend.store(DRIVER_CHATS_STORE).getAll();
        expect(records).toEqual([]);
    });
});
