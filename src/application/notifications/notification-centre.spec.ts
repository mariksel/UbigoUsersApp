import { describe, expect, it, vi } from 'vitest';

import { BANNER_TIME } from '../../application-core/notifications/banner-queue';
import { ManualClock } from '../../application-core/system/time/manual-clock.testing';
import { ManualScheduler } from '../../application-core/system/time/manual-scheduler.testing';
import { NotificationEvent } from '../../domain/notifications/notification-event';
import { NotificationKind } from '../../domain/notifications/notification-kind';
import { NotificationSettings } from '../../domain/notifications/notification-settings';
import { chatTarget, orderTarget } from '../../domain/notifications/notification-target';
import {
    SAMPLE_CONVERSATION_ID,
    SAMPLE_ORDER_ID,
    sampleNotification,
} from '../../domain/notifications/notification.testing';
import { toNotificationId } from '../../domain/notifications/notification-id';
import { Duration } from '../../domain/system/time/duration';
import { NotificationCentre } from './notification-centre';
import {
    MemoryNotificationListStore,
    MemoryNotificationSettingsStore,
    TestPushNotifications,
} from './notification-ports.testing';

const ACCEPTED = sampleNotification(NotificationEvent.OrderAccepted, 'n-1', 10);
const ON_THE_WAY = sampleNotification(NotificationEvent.OrderOnTheWay, 'n-2', 20);
const REPLY = sampleNotification(NotificationEvent.SupportReply, 'n-3', 30);
const ORDER_IN_VIEW = orderTarget(SAMPLE_ORDER_ID);
const CHAT_IN_VIEW = chatTarget(SAMPLE_CONVERSATION_ID);
const UNKNOWN_ID = toNotificationId('unknown');
const ALMOST = Duration.ofMilliseconds(BANNER_TIME.milliseconds - 1);
const ONE_MILLISECOND = Duration.ofMilliseconds(1);

interface ITestCentre {
    readonly centre: NotificationCentre;
    readonly push: TestPushNotifications;
    readonly settings: MemoryNotificationSettingsStore;
    readonly list: MemoryNotificationListStore;
    readonly scheduler: ManualScheduler;
    readonly changes: () => number;
}

/** A started notification centre over ports kept in memory, counting the changes it tells. */
async function started(list = new MemoryNotificationListStore()): Promise<ITestCentre> {
    const push = new TestPushNotifications();
    const settings = new MemoryNotificationSettingsStore();
    const clock = new ManualClock();
    const scheduler = new ManualScheduler(clock);
    const centre = new NotificationCentre({ push, settings, list, clock, scheduler });
    const listener = vi.fn<() => void>();
    centre.watch(listener);
    await centre.start();
    return { centre, push, settings, list, scheduler, changes: () => listener.mock.calls.length };
}

/** Lets the centre finish what it received. */
async function settled(): Promise<void> {
    await vi.waitFor(() => Promise.resolve());
    await Promise.resolve();
}

/** Sends notifications and waits for the centre to take them. */
async function sent(test: ITestCentre, ...notifications: (typeof ACCEPTED)[]): Promise<void> {
    notifications.forEach((notification) => {
        test.push.send(notification);
    });
    await vi.waitFor(() => {
        expect(test.list.notifications.size).toBeGreaterThanOrEqual(notifications.length);
    });
    await settled();
}

describe('the notification centre, starting', () => {
    it('asks for permission and watches the push service once, however often started', async () => {
        const test = await started();

        await test.centre.start();

        expect(test.push.permissionRequests).toBe(1);
        expect(test.push.watcherCount).toBe(1);
    });

    it('loads the list kept on the device, newest first', async () => {
        const kept = new MemoryNotificationListStore();
        await kept.put(ACCEPTED);
        await kept.put(REPLY);

        const { centre } = await started(kept);

        const ids = centre.notifications().map((notification) => notification.id);
        const idList = ids.toArray();
        expect(idList).toEqual(['n-3', 'n-1']);
    });

    it('stops watching when stopped', async () => {
        const { centre, push } = await started();

        centre.stop();

        expect(push.watcherCount).toBe(0);
    });
});

describe('the notification centre, receiving', () => {
    it('shows a banner, lists the notification unread, and keeps it on the device', async () => {
        const test = await started();

        await sent(test, ACCEPTED);

        const { centre, list } = test;
        const banner = centre.banner();
        const isMarked = centre.hasUnread();
        const count = centre.unreadCount();
        expect(banner).toBe(ACCEPTED);
        expect([isMarked, count]).toEqual([true, 1]);
        const kept = list.notifications.toArray();
        expect(kept).toEqual([ACCEPTED]);
        const changeCount = test.changes();
        expect(changeCount).toBeGreaterThan(0);
    });

    it('lists what came while the app was closed, with no banner', async () => {
        const test = await started();

        test.push.send(ACCEPTED, true);
        await vi.waitFor(() => {
            expect(test.list.notifications.size).toBe(1);
        });

        const banner = test.centre.banner();
        expect(banner).toBeUndefined();
        expect(test.centre.notifications().size).toBe(1);
    });

    it.each([
        [NotificationKind.OrderUpdates, ACCEPTED],
        [NotificationKind.SupportMessages, REPLY],
    ])('neither shows nor lists a kind turned off: %s', async (kind, notification) => {
        const test = await started();
        const off = NotificationSettings.defaults.withKind(kind, false);
        await test.settings.save(off);

        test.push.send(notification);
        await settled();
        await settled();

        const shownBanner = test.centre.banner();
        expect(shownBanner).toBeUndefined();
        expect(test.centre.notifications().size).toBe(0);
    });

    it('lists the same notification once, with one banner', async () => {
        const test = await started();

        await sent(test, ACCEPTED);
        test.push.send(ACCEPTED);
        await settled();
        await settled();

        expect(test.centre.notifications().size).toBe(1);
        test.centre.dismissBanner();
        const shownBanner = test.centre.banner();
        expect(shownBanner).toBeUndefined();
    });

    it.each([
        ['its order', ON_THE_WAY, ORDER_IN_VIEW],
        ['its chat', REPLY, CHAT_IN_VIEW],
    ])(
        'lists, with no banner, what the screen in view shows: %s',
        async (_case, notification, inView) => {
            const test = await started();
            test.centre.showing(inView);

            await sent(test, notification);

            const shownBanner = test.centre.banner();
            expect(shownBanner).toBeUndefined();
            expect(test.centre.notifications().size).toBe(1);
        },
    );
});

describe("the notification centre's banners", () => {
    it('show one at a time, each for 6 seconds on the clock', async () => {
        const test = await started();
        await sent(test, ACCEPTED, ON_THE_WAY);

        const first = test.centre.banner();
        test.scheduler.advanceBy(ALMOST);
        const stillFirst = test.centre.banner();
        test.scheduler.advanceBy(ONE_MILLISECOND);
        const second = test.centre.banner();
        test.scheduler.advanceBy(BANNER_TIME);
        const none = test.centre.banner();

        expect([first, stillFirst, second, none]).toEqual([
            ACCEPTED,
            ACCEPTED,
            ON_THE_WAY,
            undefined,
        ]);
        expect(test.scheduler.waitingCount).toBe(0);
    });

    it('show the next at once when one is swiped away', async () => {
        const test = await started();
        await sent(test, ACCEPTED, ON_THE_WAY);

        test.centre.dismissBanner();

        const banner = test.centre.banner();
        const isStillUnread = test.centre.hasUnread();
        expect(banner).toBe(ON_THE_WAY);
        expect(isStillUnread).toBe(true);
    });

    it('open what they are about when tapped, marking it read', async () => {
        const test = await started();
        await sent(test, REPLY);

        const target = await test.centre.openBanner();

        const kept = test.list.notifications.first();
        expect(target).toEqual(CHAT_IN_VIEW);
        const shownBanner = test.centre.banner();
        expect(shownBanner).toBeUndefined();
        const isUnread = test.centre.hasUnread();
        expect(isUnread).toBe(false);
        expect(kept?.isRead).toBe(true);
    });

    it('open nothing when none is on screen', async () => {
        const { centre } = await started();

        const target = await centre.openBanner();

        expect(target).toBeUndefined();
    });

    it('go when the screen in view comes to show what they are about', async () => {
        const test = await started();
        await sent(test, ACCEPTED, REPLY);

        test.centre.showing(ORDER_IN_VIEW);

        const banner = test.centre.banner();
        expect(banner).toBe(REPLY);
    });
});

describe("the notification centre's list", () => {
    it('keeps taking notifications after one could not be kept', async () => {
        const test = await started();
        test.list.failNextPut();
        test.push.send(ACCEPTED);
        await settled();

        await sent(test, ON_THE_WAY);

        const kept = test.list.notifications.map((notification) => notification.id).toArray();
        expect(kept).toEqual([ON_THE_WAY.id]);
    });

    it('opens a notification when tapped, marking it read once', async () => {
        const test = await started();
        await sent(test, ACCEPTED, REPLY);

        const target = await test.centre.open(ACCEPTED.id);
        const again = await test.centre.open(ACCEPTED.id);

        const count = test.centre.unreadCount();
        expect(target).toEqual(ORDER_IN_VIEW);
        expect(again).toEqual(ORDER_IN_VIEW);
        expect(count).toBe(1);
    });

    it('opens nothing for a notification not listed', async () => {
        const { centre } = await started();

        const target = await centre.open(UNKNOWN_ID);

        expect(target).toBeUndefined();
    });

    it('is emptied when cleared, with the banners, on the device too', async () => {
        const test = await started();
        await sent(test, ACCEPTED, REPLY);

        await test.centre.clear();

        expect(test.centre.notifications().size).toBe(0);
        const shownBanner = test.centre.banner();
        expect(shownBanner).toBeUndefined();
        expect(test.list.notifications.size).toBe(0);
        expect(test.scheduler.waitingCount).toBe(0);
    });

    it('tells nothing more to a watcher that stopped', async () => {
        const push = new TestPushNotifications();
        const list = new MemoryNotificationListStore();
        const clock = new ManualClock();
        const scheduler = new ManualScheduler(clock);
        const settings = new MemoryNotificationSettingsStore();
        const centre = new NotificationCentre({ push, settings, list, clock, scheduler });
        const listener = vi.fn<() => void>();
        const watching = centre.watch(listener);

        watching.stop();
        await centre.start();

        expect(listener).not.toHaveBeenCalled();
    });
});
