import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it } from 'vitest';

import { Clock } from '../../../application-core/system/time/clock';
import type { Scheduler } from '../../../application-core/system/time/scheduler';
import { NotificationCentre } from '../../../application/notifications/notification-centre';
import {
    MemoryNotificationListStore,
    MemoryNotificationSettingsStore,
    TestPushNotifications,
} from '../../../application/notifications/notification-ports.testing';
import { NotificationEvent } from '../../../domain/notifications/notification-event';
import { sampleNotification } from '../../../domain/notifications/notification.testing';
import { Instant } from '../../../domain/system/time/instant';
import { NotificationsPage } from './notifications-page';

const NOW = Instant.ofEpochMilliseconds(120_000);

/** A clock stopped at two minutes in, and a scheduler that never wakes. */
const CLOCK: Clock = { now: () => NOW };
const SCHEDULER = { wakeAt: () => ({ cancel: (): void => undefined }) } as unknown as Scheduler;

interface IHarness {
    readonly element: HTMLElement;
    readonly push: TestPushNotifications;
    readonly settle: () => Promise<void>;
}

async function rendered(): Promise<IHarness> {
    const push = new TestPushNotifications();
    const centre = new NotificationCentre({
        push,
        settings: new MemoryNotificationSettingsStore(),
        list: new MemoryNotificationListStore(),
        clock: CLOCK,
        scheduler: SCHEDULER,
    });
    await centre.start();
    TestBed.configureTestingModule({
        providers: [
            provideRouter([]),
            { provide: NotificationCentre, useValue: centre },
            { provide: Clock, useValue: CLOCK },
        ],
    });
    const fixture = TestBed.createComponent(NotificationsPage);
    await fixture.whenStable();
    const settle = async (): Promise<void> => {
        await new Promise((resolve) => setTimeout(resolve));
        await fixture.whenStable();
    };
    return { element: fixture.nativeElement as HTMLElement, push, settle };
}

describe('the notifications page', () => {
    it('says when there are none', async () => {
        const { element } = await rendered();

        expect(element.querySelector('h1')?.textContent).toBe('Notifications');
        expect(element.querySelector('.empty .strong')?.textContent).toBe('No notifications yet');
    });

    it('lists the notifications as they come, newest first', async () => {
        const { element, push, settle } = await rendered();
        const accepted = sampleNotification(NotificationEvent.OrderAccepted, 'n-1', 10);
        const onTheWay = sampleNotification(NotificationEvent.OrderOnTheWay, 'n-2', 60);

        push.send(accepted);
        push.send(onTheWay);
        await settle();

        const titles = [...element.querySelectorAll('.row-title')].map(
            (title) => title.textContent,
        );
        expect(titles).toEqual([
            'Your order is on the way',
            'Kodra Burger Co. accepted your order',
        ]);
    });

    it('marks the unread ones, and opens what each is about', async () => {
        const { element, push, settle } = await rendered();
        const reply = sampleNotification(NotificationEvent.SupportReply, 'n-1');

        push.send(reply);
        await settle();

        const row = element.querySelector('a.row');
        expect(row?.classList).toContain('is-unread');
        expect(row?.querySelector('.visually-hidden')?.textContent).toBe('Unread');
        expect(row?.getAttribute('href')).toBe('/support/conversation-1');
    });

    it('stops following the list when it closes', async () => {
        const { element, push, settle } = await rendered();
        TestBed.resetTestingModule();
        const reply = sampleNotification(NotificationEvent.SupportReply, 'n-1');

        push.send(reply);
        await settle();

        const row = element.querySelector('a.row');
        expect(row).toBeNull();
    });
});
