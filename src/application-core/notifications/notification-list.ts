import type { List } from 'immutable';

import type { Notification } from '../../domain/notifications/notification';
import type { NotificationId } from '../../domain/notifications/notification-id';
import { byTime } from '../../domain/system/time/instant';
import { toCount } from '../../domain/system/math/math';
import type { Count } from '../../domain/system/math/math';

/** Newest first; the same moment keeps the order they came in. */
const newestFirst = (first: Notification, second: Notification): number =>
    byTime(second.receivedAt, first.receivedAt);

/**
 * The notifications list behind the home bell (FND-40), newest first: these rules keep it, and
 * the device store holds it.
 */

/** Whether a list already has a notification, by its ID. */
export const isListed = (list: List<Notification>, id: NotificationId): boolean =>
    list.some((notification) => notification.id === id);

/**
 * The list with a notification added in its place, newest first. A notification already listed
 * changes nothing, so the same news is never listed twice.
 */
export function addToList(
    list: List<Notification>,
    notification: Notification,
): List<Notification> {
    if (isListed(list, notification.id)) {
        return list;
    }
    const added = list.push(notification);
    return added.sort(newestFirst);
}

/** The list with one notification read, as when it is tapped. Others are left alone. */
export function markReadInList(list: List<Notification>, id: NotificationId): List<Notification> {
    return list.map((notification) =>
        notification.id === id && !notification.isRead ? notification.asRead() : notification,
    );
}

/** How many notifications in a list are unread. */
export function unreadCount(list: List<Notification>): Count {
    const unread = list.count((notification) => !notification.isRead);
    return toCount(unread);
}

/** Whether any notification in a list is unread, so the bell shows its marker. */
export const hasUnread = (list: List<Notification>): boolean =>
    list.some((notification) => !notification.isRead);
