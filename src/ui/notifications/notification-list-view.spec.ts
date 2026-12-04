import { List } from 'immutable';
import { describe, expect, it } from 'vitest';

import { NotificationEvent } from '../../domain/notifications/notification-event';
import { sampleNotification } from '../../domain/notifications/notification.testing';
import { Instant } from '../../domain/system/time/instant';
import { IconName } from '../system/components/icon/icon-shapes';
import { formatWhen, notificationRow, notificationRows } from './notification-list-view';

/** 2026-12-03 at 19:05 in Tirana, which is UTC+1 in December. */
const EVENING_UTC = Date.UTC(2026, 11, 3, 18, 5);
const LATER_UTC = Date.UTC(2026, 11, 3, 20, 0);
const NEXT_DAY_UTC = Date.UTC(2026, 11, 4, 9, 0);
const EVENING = Instant.ofEpochMilliseconds(EVENING_UTC);
const LATER = Instant.ofEpochMilliseconds(LATER_UTC);
const NEXT_DAY = Instant.ofEpochMilliseconds(NEXT_DAY_UTC);

describe('when a notification came', () => {
    it('is the time, the same day', () => {
        const when = formatWhen(EVENING, LATER);

        expect(when).toBe('19:05');
    });

    it('is the day and time, before', () => {
        const when = formatWhen(EVENING, NEXT_DAY);

        expect(when).toBe('3 Dec, 19:05');
    });
});

describe('a notification row', () => {
    it("words an order's news as its banner does, opening the order", () => {
        const notification = sampleNotification(NotificationEvent.OrderAccepted, 'n-1');

        const row = notificationRow(notification, notification.receivedAt);

        expect(row).toEqual({
            id: 'n-1',
            title: 'Kodra Burger Co. accepted your order',
            text: 'Ready in about 20 min.',
            when: '01:00',
            link: '/orders/order-1',
            icon: IconName.Orders,
            isUnread: true,
        });
    });

    it("shows support's reply with the chat icon, opening the chat", () => {
        const notification = sampleNotification(NotificationEvent.SupportReply, 'n-2');

        const row = notificationRow(notification, notification.receivedAt);

        expect(row.icon).toBe(IconName.Chat);
        expect(row.link).toBe('/support/conversation-1');
    });

    it.each([
        [NotificationEvent.DriverMessage, IconName.Chat, '/orders/order-1'],
        [NotificationEvent.PartDeclined, IconName.Orders, '/orders/order-1'],
        [NotificationEvent.CreditsReceived, IconName.Bell, ''],
        [NotificationEvent.RenewalRefused, IconName.Bell, ''],
        [NotificationEvent.FriendJoined, IconName.Bell, ''],
    ])('shows %s with the %s icon, opening %j', (event, icon, link) => {
        const notification = sampleNotification(event, 'n-4');

        const row = notificationRow(notification, notification.receivedAt);

        expect(row.icon).toBe(icon);
        expect(row.link).toBe(link);
    });

    it('is not marked once read', () => {
        const notification = sampleNotification(NotificationEvent.OrderDelivered, 'n-3').asRead();

        const row = notificationRow(notification, notification.receivedAt);

        expect(row.isUnread).toBe(false);
    });
});

describe('the rows', () => {
    it('keep the list order', () => {
        const first = sampleNotification(NotificationEvent.OrderOnTheWay, 'n-2', 60);
        const second = sampleNotification(NotificationEvent.OrderAccepted, 'n-1');
        const list = List([first, second]);

        const rows = notificationRows(list, EVENING);

        const ids = rows.map((row) => row.id);
        expect(ids).toEqual(['n-2', 'n-1']);
    });
});
