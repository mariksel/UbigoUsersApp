import { afterEach, describe, expect, it, vi } from 'vitest';

import { PushPermission } from '../../application-core/notifications/push-permission';
import type { IReceivedNotification } from '../../application-core/notifications/received-notification';
import type { ISoldOutChange } from '../../application-core/orders/sold-out-items';
import type { IMessageArrival } from '../../application-core/support/message-arrival';
import type { ISubscription } from '../../application-core/system/subscription';
import { MANUAL_CLOCK_START } from '../../application-core/system/time/manual-clock.testing';
import type { Notification } from '../../domain/notifications/notification';
import { NotificationEvent } from '../../domain/notifications/notification-event';
import { sampleNotification } from '../../domain/notifications/notification.testing';
import { OrderStatus } from '../../domain/orders/order-status';
import { SoldOutPrompt } from '../../domain/orders/sold-out-prompt';
import { toSoldOutPromptId } from '../../domain/orders/sold-out-prompt-id';
import { toConversationId } from '../../domain/support/conversation-id';
import { MessageAuthor } from '../../domain/support/message-author';
import { toMessageId } from '../../domain/support/message-id';
import { toIdempotencyKey } from '../../domain/system/ids/idempotency-key';
import type { OrderId } from '../../domain/system/ids/order-id';
import { toOrderId } from '../../domain/system/ids/order-id';
import { toCount } from '../../domain/system/math/math';
import { toMoney } from '../../domain/system/money/numbers';
import type { IndexedDbFakeBackendData } from '../system/fake-backend/indexed-db-fake-backend-data';
import { QOFTE } from '../orders/orders.testing';
import { snapshotOf } from '../support/stub-orders.testing';
import type { ITestSupport } from '../support/support.testing';
import { signIn, testSupport } from '../support/support.testing';
import type { IPushSources } from './fake-push-notifications';
import { FakePushNotifications } from './fake-push-notifications';

const KEY = toIdempotencyKey('key-1');
const OPENED: IndexedDbFakeBackendData[] = [];

/** A source of one kind of change, which a test sends by hand. */
class StubSource<TChange> {
    listeners: readonly ((change: TChange) => void)[] = [];

    watch(listener: (change: TChange) => void): ISubscription {
        this.listeners = [...this.listeners, listener];
        return {
            stop: (): void => {
                this.listeners = this.listeners.filter((known) => known !== listener);
            },
        };
    }

    send(change: TChange): void {
        this.listeners.forEach((listener) => {
            listener(change);
        });
    }
}

/** What the push service reads of orders, set by each test. */
class StubOrderFacts {
    scheduled: readonly OrderId[] = [];

    isScheduled(orderId: OrderId): Promise<boolean> {
        const isScheduled = this.scheduled.includes(orderId);
        return Promise.resolve(isScheduled);
    }

    restaurantNameOf(): Promise<string | null> {
        return Promise.resolve('Pizzeria Vesa');
    }
}

interface ITestPush {
    readonly fake: ITestSupport;
    readonly push: FakePushNotifications;
    readonly received: readonly IReceivedNotification[];
    readonly soldOut: StubSource<ISoldOutChange>;
    readonly driver: StubSource<IMessageArrival>;
    readonly news: StubSource<Notification>;
    readonly facts: StubOrderFacts;
}

/** The fake push service over the Orders stub, the Support fake and stubs for the rest. */
function pushOver(fake: ITestSupport): Omit<ITestPush, 'received'> {
    const soldOut = new StubSource<ISoldOutChange>();
    const driver = new StubSource<IMessageArrival>();
    const news = new StubSource<Notification>();
    const facts = new StubOrderFacts();
    const sources: IPushSources = {
        orders: fake.orders,
        support: fake.support,
        soldOut: { watchPrompts: (listener) => soldOut.watch(listener) },
        driverChat: { watchDriverMessages: (listener) => driver.watch(listener) },
        orderFacts: facts,
        news: {
            watch: (listener) =>
                news.watch((notification) => {
                    listener(notification, false);
                }),
        },
    };
    const push = new FakePushNotifications(sources);
    return { fake, push, soldOut, driver, news, facts };
}

/** The push service, watched, with what it received. */
async function testPush(): Promise<ITestPush> {
    const fake = testSupport();
    OPENED.push(fake.backend);
    await signIn(fake);
    const parts = pushOver(fake);
    const received: IReceivedNotification[] = [];
    parts.push.watch((notification) => {
        received.push(notification);
    });
    return { ...parts, received };
}

/** A sold-out prompt on `order-1`, raised at the start of the clock. */
const PROMPT = SoldOutPrompt.create({
    id: toSoldOutPromptId('prompt-1'),
    orderId: toOrderId('order-1'),
    lineIndex: toCount(0),
    substituteItemId: QOFTE.menuItemId,
    substituteName: 'Margherita',
    substitutePrice: toMoney(900),
    isSubstituteAgeRestricted: false,
    raisedAt: MANUAL_CLOCK_START,
    answer: null,
    answeredAt: null,
});

/** A message from the driver of an order. */
const fromDriver = (orderId: OrderId | null): IMessageArrival => ({
    conversationId: toConversationId('driver-chat-1'),
    orderId,
    message: {
        id: toMessageId('message-1'),
        author: MessageAuthor.Driver,
        text: 'I am outside.',
        sentAt: MANUAL_CLOCK_START,
        idempotencyKey: null,
    },
    isCatchUp: true,
});

afterEach(async () => {
    const closing = OPENED.splice(0).map((backend) => backend.close());
    await Promise.all(closing);
});

describe('the fake push service', () => {
    it('grants permission', async () => {
        const { push } = await testPush();

        const permission = await push.requestPermission();

        expect(permission).toBe(PushPermission.Granted);
    });

    it("notifies of an order's change that notifies, in order, marking a catch-up", async () => {
        const { fake, received } = await testPush();
        const accepted = snapshotOf('order-1', OrderStatus.Preparing);
        const delivered = snapshotOf('order-2', OrderStatus.Delivered);

        fake.orders.tell(accepted, MANUAL_CLOCK_START);
        fake.orders.tell(delivered, MANUAL_CLOCK_START, true);

        await vi.waitFor(() => {
            expect(received).toHaveLength(2);
        });
        expect(received).toMatchObject([
            {
                notification: { event: NotificationEvent.OrderAccepted },
                didArriveWhileClosed: false,
            },
            {
                notification: { event: NotificationEvent.OrderDelivered },
                didArriveWhileClosed: true,
            },
        ]);
    });

    it("tells a scheduled order's acceptance as such", async () => {
        const { fake, received, facts } = await testPush();
        const accepted = snapshotOf('order-1', OrderStatus.Preparing);
        facts.scheduled = [accepted.order.id];

        fake.orders.tell(accepted, MANUAL_CLOCK_START);

        await vi.waitFor(() => {
            expect(received).toHaveLength(1);
        });
        expect(received[0]?.notification.event).toBe(NotificationEvent.ScheduledOrderAccepted);
    });

    it("leaves a combined delivery's declined parts to the news feed", async () => {
        const { fake, received } = await testPush();
        const accepted = snapshotOf('order-1', OrderStatus.Preparing);

        fake.orders.tell(accepted, MANUAL_CLOCK_START, true);

        await vi.waitFor(() => {
            expect(received).toHaveLength(1);
        });
        expect(received[0]?.notification.event).toBe(NotificationEvent.OrderAccepted);
    });

    it('does not notify of a change that does not', async () => {
        const { fake, received } = await testPush();
        const cancelled = snapshotOf('order-1', OrderStatus.Cancelled);

        fake.orders.tell(cancelled, MANUAL_CLOCK_START);
        await Promise.resolve();

        expect(received).toHaveLength(0);
    });

    it('tells a sold-out prompt raised, with its restaurant', async () => {
        const { soldOut, received } = await testPush();

        soldOut.send({ prompt: PROMPT, at: MANUAL_CLOCK_START });

        await vi.waitFor(() => {
            expect(received).toHaveLength(1);
        });
        expect(received[0]).toMatchObject({
            notification: {
                event: NotificationEvent.SoldOutPrompt,
                restaurantName: 'Pizzeria Vesa',
            },
            didArriveWhileClosed: false,
        });
    });

    it("tells the driver's message, marking a catch-up", async () => {
        const { driver, received } = await testPush();
        const orderId = toOrderId('order-1');
        const arrival = fromDriver(orderId);

        driver.send(arrival);

        expect(received).toMatchObject([
            {
                notification: { event: NotificationEvent.DriverMessage, orderId },
                didArriveWhileClosed: true,
            },
        ]);
    });

    it('tells the news it reads, as it reads it', async () => {
        const { news, received } = await testPush();
        const credits = sampleNotification(NotificationEvent.CreditsReceived, 'n-1');

        news.send(credits);

        expect(received).toEqual([{ notification: credits, didArriveWhileClosed: false }]);
    });

    it("notifies of support's reply, not the customer's message", async () => {
        const { fake, received } = await testPush();
        const opened = await fake.support.openConversation(null);
        const conversationId = opened.isOk ? opened.value.id : toConversationId('none');
        const request = { conversationId, idempotencyKey: KEY, text: 'Hello' };
        await fake.support.sendMessage(request);

        await fake.support.sendPendingRepliesNow();

        await vi.waitFor(() => {
            expect(received).toHaveLength(1);
        });
        expect(received[0]).toMatchObject({
            notification: { event: NotificationEvent.SupportReply, conversationId },
            didArriveWhileClosed: false,
        });
    });

    it('stops notifying once stopped', () => {
        const fake = testSupport();
        OPENED.push(fake.backend);
        const { push, soldOut, driver, news } = pushOver(fake);
        const listener = vi.fn<(received: IReceivedNotification) => void>();
        const accepted = snapshotOf('order-1', OrderStatus.Preparing);
        const watching = push.watch(listener);

        watching.stop();
        fake.orders.tell(accepted, MANUAL_CLOCK_START);

        expect(listener).not.toHaveBeenCalled();
        const watchers = [soldOut, driver, news].map((source) => source.listeners.length);
        expect(fake.orders.watcherCount).toBe(0);
        expect(watchers).toEqual([0, 0, 0]);
    });
});
