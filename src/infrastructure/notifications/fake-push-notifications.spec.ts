import { afterEach, describe, expect, it, vi } from 'vitest';

import { PushPermission } from '../../application-core/notifications/push-permission';
import type { IReceivedNotification } from '../../application-core/notifications/received-notification';
import { NotificationEvent } from '../../domain/notifications/notification-event';
import { OrderStatus } from '../../domain/orders/order-status';
import { toConversationId } from '../../domain/support/conversation-id';
import { toIdempotencyKey } from '../../domain/system/ids/idempotency-key';
import { MANUAL_CLOCK_START } from '../../application-core/system/time/manual-clock.testing';
import type { IndexedDbFakeBackendData } from '../system/fake-backend/indexed-db-fake-backend-data';
import { snapshotOf } from '../support/stub-orders.testing';
import type { ITestSupport } from '../support/support.testing';
import { signIn, testSupport } from '../support/support.testing';
import { FakePushNotifications } from './fake-push-notifications';

const KEY = toIdempotencyKey('key-1');
const OPENED: IndexedDbFakeBackendData[] = [];

interface ITestPush {
    readonly fake: ITestSupport;
    readonly push: FakePushNotifications;
    readonly received: readonly IReceivedNotification[];
}

/** The fake push service over the Orders stub and the Support fake, with what it received. */
async function testPush(): Promise<ITestPush> {
    const fake = testSupport();
    OPENED.push(fake.backend);
    await signIn(fake);
    const push = new FakePushNotifications(fake.orders, fake.support);
    const received: IReceivedNotification[] = [];
    push.watch((notification) => {
        received.push(notification);
    });
    return { fake, push, received };
}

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

    it("notifies of an order's change that notifies, marking a catch-up as such", async () => {
        const { fake, received } = await testPush();
        const accepted = snapshotOf('order-1', OrderStatus.Preparing);
        const delivered = snapshotOf('order-2', OrderStatus.Delivered);

        fake.orders.tell(accepted, MANUAL_CLOCK_START);
        fake.orders.tell(delivered, MANUAL_CLOCK_START, true);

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

    it('does not notify of a change that does not', async () => {
        const { fake, received } = await testPush();
        const cancelled = snapshotOf('order-1', OrderStatus.Cancelled);

        fake.orders.tell(cancelled, MANUAL_CLOCK_START);

        expect(received).toHaveLength(0);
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
        const push = new FakePushNotifications(fake.orders, fake.support);
        const listener = vi.fn<(received: IReceivedNotification) => void>();
        const accepted = snapshotOf('order-1', OrderStatus.Preparing);
        const watching = push.watch(listener);

        watching.stop();
        fake.orders.tell(accepted, MANUAL_CLOCK_START);

        expect(listener).not.toHaveBeenCalled();
        expect(fake.orders.watcherCount).toBe(0);
    });
});
