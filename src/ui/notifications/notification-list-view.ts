import type { List } from 'immutable';

import type { Notification } from '../../domain/notifications/notification';
import { NotificationEvent } from '../../domain/notifications/notification-event';
import { NotificationKind } from '../../domain/notifications/notification-kind';
import type { Instant } from '../../domain/system/time/instant';
import { formatTimeOfDay, tiraneTimeOf } from '../../domain/system/time/tirane-time';
import { notificationBanner } from '../shell/banners';
import { IconName } from '../system/components/icon/icon-shapes';
import { TEXT } from '../system/text/text';

/** A notification as the list behind the bell shows it (FND-40). */
export interface INotificationRow {
    /** Which notification it is. */
    readonly id: string;
    /** What happened, as its banner words it: `Pizzeria Vesa accepted your order`. */
    readonly title: string;
    /** More about it, as its banner words it: `Ready in about 20 min.` */
    readonly text: string;
    /** When it came: the time today, or the day and time before. */
    readonly when: string;
    /** What it opens: its order, or its chat; nothing yet for a screen I03 builds. */
    readonly link: string;
    /** Its icon: the chat's for a message, an order's for order news, the bell's for the rest. */
    readonly icon: IconName;
    /** Whether it is unread, so the list marks it. */
    readonly isUnread: boolean;
}

/** Whether two moments fall on the same day in Albania. */
function isSameDay(first: Instant, second: Instant): boolean {
    const one = tiraneTimeOf(first);
    const other = tiraneTimeOf(second);
    return one.year === other.year && one.month === other.month && one.day === other.day;
}

/** When a notification came: `19:05` today, `2 Dec, 19:05` before. */
export function formatWhen(at: Instant, now: Instant): string {
    const time = formatTimeOfDay(at);
    if (isSameDay(at, now)) {
        return time;
    }
    const { day, month } = tiraneTimeOf(at);
    const words = TEXT.notificationList;
    const monthName = words.months[month - 1] ?? '';
    return words.dayAndTime(day, monthName, time);
}

/** A notification's icon: a message's chat, an order's news, or the bell for the rest. */
function iconOf(notification: Notification): IconName {
    const kind = notification.kind();
    const isMessage =
        kind === NotificationKind.SupportMessages ||
        notification.event === NotificationEvent.DriverMessage;
    if (isMessage) {
        return IconName.Chat;
    }
    return kind === NotificationKind.OrderUpdates ? IconName.Orders : IconName.Bell;
}

/** A notification's row in the list. */
export function notificationRow(notification: Notification, now: Instant): INotificationRow {
    const { banner, link } = notificationBanner(notification);
    return {
        id: notification.id,
        title: banner.title,
        text: banner.text,
        when: formatWhen(notification.receivedAt, now),
        link,
        icon: iconOf(notification),
        isUnread: !notification.isRead,
    };
}

/** The list's rows, newest first, as the notification centre keeps them. */
export const notificationRows = (
    list: List<Notification>,
    now: Instant,
): readonly INotificationRow[] =>
    list.map((notification) => notificationRow(notification, now)).toArray();
