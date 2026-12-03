import { List } from 'immutable';

import type { Notification } from '../../domain/notifications/notification';
import type { NotificationTarget } from '../../domain/notifications/notification-target';
import { isSameTarget } from '../../domain/notifications/notification-target';
import { Duration } from '../../domain/system/time/duration';
import type { Instant } from '../../domain/system/time/instant';

const BANNER_SECONDS = 6;

/** How long a banner stays on screen, unless it is tapped or swiped away. */
export const BANNER_TIME = Duration.ofSeconds(BANNER_SECONDS);

/** The banner on screen, and until when. */
export interface IShownBanner {
    /** The notification it shows. */
    readonly notification: Notification;
    /** When it goes, unless it is tapped or swiped away first. */
    readonly until: Instant;
}

/**
 * The in-app banners: at most one on screen, the rest waiting their turn, oldest first
 * (docs/design/modules/notifications.md).
 */
export interface IBannerQueue {
    /** The banner on screen; `null` when none is. */
    readonly shown: IShownBanner | null;
    /** The notifications waiting for a banner, oldest first. */
    readonly waiting: List<Notification>;
}

/** No banner on screen, and none waiting. */
export const EMPTY_BANNER_QUEUE: IBannerQueue = Object.freeze({
    shown: null,
    waiting: List<Notification>(),
});

/** Whether the screen in view already shows what a notification is about. */
function isInView(notification: Notification, inView: NotificationTarget | undefined): boolean {
    if (inView === undefined) {
        return false;
    }
    const target = notification.target();
    return isSameTarget(target, inView);
}

/** The next waiting notification not in view on screen from now, and the rest still waiting. */
function showNext(
    waiting: List<Notification>,
    now: Instant,
    inView: NotificationTarget | undefined,
): IBannerQueue {
    const remaining = waiting.filter((notification) => !isInView(notification, inView));
    const next = remaining.first();
    if (next === undefined) {
        return EMPTY_BANNER_QUEUE;
    }
    const until = now.plus(BANNER_TIME);
    const shown: IShownBanner = { notification: next, until };
    return Object.freeze({ shown, waiting: remaining.rest() });
}

/**
 * Adds a notification's banner: shown now when none is on screen, or waiting its turn. None is
 * added for what the screen in view already shows.
 */
export function queueBanner(
    queue: IBannerQueue,
    notification: Notification,
    now: Instant,
    inView: NotificationTarget | undefined,
): IBannerQueue {
    if (isInView(notification, inView)) {
        return queue;
    }
    const waiting = queue.waiting.push(notification);
    if (queue.shown === null) {
        return showNext(waiting, now, inView);
    }
    return Object.freeze({ shown: queue.shown, waiting });
}

/** Ends the banner on screen once its time is up, showing the next one waiting. */
export function expireBanner(
    queue: IBannerQueue,
    now: Instant,
    inView: NotificationTarget | undefined,
): IBannerQueue {
    if (queue.shown === null || now.isBefore(queue.shown.until)) {
        return queue;
    }
    return showNext(queue.waiting, now, inView);
}

/**
 * Takes the banner on screen away, because it was tapped or swiped away, showing the next one
 * waiting.
 */
export function dismissBanner(
    queue: IBannerQueue,
    now: Instant,
    inView: NotificationTarget | undefined,
): IBannerQueue {
    if (queue.shown === null) {
        return queue;
    }
    return showNext(queue.waiting, now, inView);
}

/**
 * Follows the screen in view: banners about what it now shows are dropped, the one on screen
 * included, which the next one waiting replaces.
 */
export function followView(
    queue: IBannerQueue,
    now: Instant,
    inView: NotificationTarget | undefined,
): IBannerQueue {
    const shown = queue.shown;
    if (shown !== null && isInView(shown.notification, inView)) {
        return showNext(queue.waiting, now, inView);
    }
    const waiting = queue.waiting.filter((notification) => !isInView(notification, inView));
    if (waiting.size === queue.waiting.size) {
        return queue;
    }
    return Object.freeze({ shown, waiting });
}
