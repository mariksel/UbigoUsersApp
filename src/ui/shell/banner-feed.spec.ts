import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';

import type { ISmsMessage } from '../../application-core/account/sms-message';
import { SmsInbox } from '../../application-core/account/sms-inbox';
import { FakeBackendData } from '../../application-core/system/fake-backend/fake-backend-data';
import type { ISubscription } from '../../application-core/system/subscription';
import { ManualClock } from '../../application-core/system/time/manual-clock.testing';
import { ManualScheduler } from '../../application-core/system/time/manual-scheduler.testing';
import { NotificationCentre } from '../../application/notifications/notification-centre';
import {
    MemoryNotificationListStore,
    MemoryNotificationSettingsStore,
    TestPushNotifications,
} from '../../application/notifications/notification-ports.testing';
import { SignInCode } from '../../domain/account/sign-in-code';
import { NotificationEvent } from '../../domain/notifications/notification-event';
import { sampleNotification } from '../../domain/notifications/notification.testing';
import { PhoneNumber } from '../../domain/system/albania/phone-number';
import { dummyInternational, DummyMobile } from '../../domain/system/albania/dummy-phone-numbers';
import { Instant } from '../../domain/system/time/instant';
import { BannerFeed } from './banner-feed';
import { ShellSlots } from './shell-slots';

/** An SMS inbox a test delivers to. */
class TestSmsInbox extends SmsInbox {
    private listeners: readonly ((message: ISmsMessage) => void)[] = [];

    deliver(digits: string, isSimulated = true): void {
        const message: ISmsMessage = {
            phoneNumber: PhoneNumber.create({
                international: dummyInternational(DummyMobile.DemoCustomer),
            }),
            code: SignInCode.create({ digits }),
            receivedAt: Instant.ofEpochMilliseconds(0),
            isSimulated,
        };
        this.listeners.forEach((listener) => {
            listener(message);
        });
    }

    watch(listener: (message: ISmsMessage) => void): ISubscription {
        this.listeners = [...this.listeners, listener];
        return { stop: (): void => undefined };
    }

    lastMessage(): ISmsMessage | undefined {
        return undefined;
    }
}

/** The fake backend's flag for unreadable data, as a test sets it. */
function backendThatWasReset(wasReset: boolean): FakeBackendData {
    return { wasResetForUnreadableData: () => wasReset } as unknown as FakeBackendData;
}

interface IFeedTest {
    readonly feed: BannerFeed;
    readonly slots: ShellSlots;
    readonly push: TestPushNotifications;
    readonly inbox: TestSmsInbox;
    readonly centre: NotificationCentre;
}

async function feedWith(wasReset = false): Promise<IFeedTest> {
    const clock = new ManualClock();
    const scheduler = new ManualScheduler(clock);
    const push = new TestPushNotifications();
    const settings = new MemoryNotificationSettingsStore();
    const list = new MemoryNotificationListStore();
    const centre = new NotificationCentre({ push, settings, list, clock, scheduler });
    const inbox = new TestSmsInbox();
    await centre.start();
    TestBed.configureTestingModule({
        providers: [
            { provide: NotificationCentre, useValue: centre },
            { provide: SmsInbox, useValue: inbox },
            { provide: FakeBackendData, useValue: backendThatWasReset(wasReset) },
        ],
    });
    const feed = TestBed.inject(BannerFeed);
    const slots = TestBed.inject(ShellSlots);
    return { feed, slots, push, inbox, centre };
}

/** Lets the centre store what it received. */
const settled = (): Promise<void> => new Promise((resolve) => setTimeout(resolve));

describe('the banner feed', () => {
    it('shows nothing while nothing came', async () => {
        const { slots } = await feedWith();

        const shown = slots.banner();
        expect(shown).toBeUndefined();
    });

    it("shows the notification centre's banner, red for a declined order", async () => {
        const { slots, push } = await feedWith();
        const declined = sampleNotification(NotificationEvent.OrderDeclined, 'n-1');

        push.send(declined);
        await settled();

        const shown = slots.banner();
        expect(shown?.banner.tone).toBe('error');
        expect(shown?.link).toBe('/orders/order-1');
    });

    it('reads a notification whose banner was tapped', async () => {
        const { feed, slots, push, centre } = await feedWith();
        const onTheWay = sampleNotification(NotificationEvent.OrderOnTheWay, 'n-1');
        push.send(onTheWay);
        await settled();

        feed.opened();
        await settled();

        const shown = slots.banner();
        expect(shown).toBeUndefined();
        const hasUnread = centre.hasUnread();
        expect(hasUnread).toBe(false);
    });

    it('takes a dismissed notification away, unread', async () => {
        const { feed, slots, push, centre } = await feedWith();
        const onTheWay = sampleNotification(NotificationEvent.OrderOnTheWay, 'n-1');
        push.send(onTheWay);
        await settled();

        feed.dismissed();

        const shown = slots.banner();
        expect(shown).toBeUndefined();
        const hasUnread = centre.hasUnread();
        expect(hasUnread).toBe(true);
    });

    it('raises no banner about the screen in view', async () => {
        const { feed, slots, push } = await feedWith();
        feed.follow('/orders/order-1');

        const onTheWay = sampleNotification(NotificationEvent.OrderOnTheWay, 'n-1');
        push.send(onTheWay);
        await settled();

        const shown = slots.banner();
        expect(shown).toBeUndefined();
    });

    it('shows the fake SMS code before a notification, until it is dismissed', async () => {
        const { feed, slots, push, inbox } = await feedWith();
        const onTheWay = sampleNotification(NotificationEvent.OrderOnTheWay, 'n-1');
        push.send(onTheWay);
        await settled();

        inbox.deliver('482913');
        const sms = slots.banner()?.banner.source;
        feed.dismissed();
        const next = slots.banner()?.banner.title;

        expect(sms).toBe('Demo SMS · simulated');
        expect(next).toBe('Your order is on the way');
    });

    it('takes a tapped SMS banner away', async () => {
        const { feed, slots, inbox } = await feedWith();
        inbox.deliver('482913');

        feed.opened();

        const shown = slots.banner();
        expect(shown).toBeUndefined();
    });

    it('shows no banner for a real SMS', async () => {
        const { slots, inbox } = await feedWith();

        inbox.deliver('482913', false);

        const shown = slots.banner();
        expect(shown).toBeUndefined();
    });

    it('says first that the demo data was reset because it could not be read', async () => {
        const { feed, slots, inbox } = await feedWith(true);
        inbox.deliver('482913');

        const notice = slots.banner()?.banner.title;
        feed.dismissed();
        const next = slots.banner()?.banner.source;

        expect(notice).toBe('The demo data was reset');
        expect(next).toBe('Demo SMS · simulated');
    });

    it('works without the fakes bound', () => {
        const feed = TestBed.inject(BannerFeed);
        const slots = TestBed.inject(ShellSlots);

        feed.follow('/orders/order-1');
        feed.opened();
        feed.dismissed();

        const shown = slots.banner();
        expect(shown).toBeUndefined();
    });
});
