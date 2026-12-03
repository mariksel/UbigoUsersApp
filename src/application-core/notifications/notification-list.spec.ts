import { List } from 'immutable';
import { describe, expect, it } from 'vitest';

import { NotificationEvent } from '../../domain/notifications/notification-event';
import { toNotificationId } from '../../domain/notifications/notification-id';
import { sampleNotification } from '../../domain/notifications/notification.testing';
import { addToList, hasUnread, isListed, markReadInList, unreadCount } from './notification-list';

const OLDEST = sampleNotification(NotificationEvent.OrderAccepted, 'n-1', 10);
const MIDDLE = sampleNotification(NotificationEvent.SupportReply, 'n-2', 20);
const NEWEST = sampleNotification(NotificationEvent.OrderDelivered, 'n-3', 30);
const N_2 = toNotificationId('n-2');
const UNKNOWN = toNotificationId('n-9');

const idsOf = (list: List<{ readonly id: string }>): string[] =>
    list.map((notification) => notification.id).toArray();

/** The sample notifications, listed in the order given. */
function listOf(...notifications: (typeof OLDEST)[]): List<typeof OLDEST> {
    const empty = List<typeof OLDEST>();
    return notifications.reduce(addToList, empty);
}

describe('the notifications list', () => {
    it('keeps the newest first, whatever order they come in', () => {
        const list = listOf(MIDDLE, NEWEST, OLDEST);

        const ids = idsOf(list);
        expect(ids).toEqual(['n-3', 'n-2', 'n-1']);
    });

    it('lists the same notification once', () => {
        const list = listOf(OLDEST);

        const again = addToList(list, OLDEST);

        expect(again).toBe(list);
    });

    it('says whether a notification is listed', () => {
        const list = listOf(OLDEST, MIDDLE);

        const isMiddleListed = isListed(list, N_2);
        const isUnknownListed = isListed(list, UNKNOWN);

        expect([isMiddleListed, isUnknownListed]).toEqual([true, false]);
    });

    it('counts the unread, and marks the bell while any is', () => {
        const list = listOf(OLDEST, MIDDLE, NEWEST);

        const count = unreadCount(list);
        const isMarked = hasUnread(list);

        expect(count).toBe(3);
        expect(isMarked).toBe(true);
    });

    it('marks one read when it is tapped, leaving the rest unread', () => {
        const list = listOf(OLDEST, MIDDLE, NEWEST);

        const marked = markReadInList(list, N_2);

        const reads = marked.map((notification) => notification.isRead).toArray();
        expect(reads).toEqual([false, true, false]);
    });

    it('marks the bell no longer once every one is read', () => {
        const list = listOf(MIDDLE);

        const marked = markReadInList(list, N_2);

        const isMarked = hasUnread(marked);
        const count = unreadCount(marked);
        expect(isMarked).toBe(false);
        expect(count).toBe(0);
    });

    it('keeps a read notification the same when it is tapped again', () => {
        const list = listOf(MIDDLE);
        const read = markReadInList(list, N_2);

        const again = markReadInList(read, N_2);

        const [first] = again;
        const [expected] = read;
        expect(first).toBe(expected);
    });
});
