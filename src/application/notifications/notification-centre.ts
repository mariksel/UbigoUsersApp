import { List } from 'immutable';

import type { IBannerQueue } from '../../application-core/notifications/banner-queue';
import {
    dismissBanner,
    EMPTY_BANNER_QUEUE,
    expireBanner,
    followView,
    queueBanner,
} from '../../application-core/notifications/banner-queue';
import type { NotificationListStore } from '../../application-core/notifications/notification-list-store';
import {
    addToList,
    hasUnread,
    isListed,
    markReadInList,
    unreadCount,
} from '../../application-core/notifications/notification-list';
import type { NotificationSettingsStore } from '../../application-core/notifications/notification-settings-store';
import type { PushNotifications } from '../../application-core/notifications/push-notifications';
import type { IReceivedNotification } from '../../application-core/notifications/received-notification';
import type { ISubscription } from '../../application-core/system/subscription';
import type { Clock } from '../../application-core/system/time/clock';
import type { Scheduler } from '../../application-core/system/time/scheduler';
import type { IWakeUp } from '../../application-core/system/time/wake-up';
import type { Notification } from '../../domain/notifications/notification';
import type { NotificationId } from '../../domain/notifications/notification-id';
import type { NotificationTarget } from '../../domain/notifications/notification-target';
import type { Count } from '../../domain/system/math/math';

/** The outside things the notification centre needs. */
export interface INotificationCentreParts {
    readonly push: PushNotifications;
    readonly settings: NotificationSettingsStore;
    readonly list: NotificationListStore;
    readonly clock: Clock;
    readonly scheduler: Scheduler;
}

/**
 * Receives the customer's notifications and decides what to do with each: a kind the settings
 * turn off is dropped; the rest go into the list behind the bell, unread, and raise a banner
 * unless they came while the app was closed or the screen in view already shows what they are
 * about. One banner shows at a time, for 6 seconds on the clock, the rest waiting their turn
 * (docs/design/modules/notifications.md). The shell renders its banner and bell from it.
 */
export class NotificationCentre {
    private queue: IBannerQueue = EMPTY_BANNER_QUEUE;
    private listed: List<Notification> = List();
    private inView: NotificationTarget | undefined = undefined;
    private listeners: readonly (() => void)[] = [];
    private subscription: ISubscription | undefined = undefined;
    private bannerWakeUp: IWakeUp | undefined = undefined;
    private work: Promise<void> = Promise.resolve();

    constructor(private readonly parts: INotificationCentreParts) {}

    /**
     * Loads the list kept on the device and starts receiving notifications. Starting again does
     * nothing.
     */
    async start(): Promise<void> {
        if (this.subscription !== undefined) {
            return;
        }
        this.subscription = this.parts.push.watch((received) => {
            void this.enqueue(async () => {
                await this.receive(received);
            });
        });
        await this.enqueue(async () => {
            const kept = await this.parts.list.readAll();
            this.listed = kept.reduce(addToList, this.listed);
            this.changed();
        });
        await this.parts.push.requestPermission();
    }

    /** Stops receiving notifications and takes the banner away. */
    stop(): void {
        this.subscription?.stop();
        this.subscription = undefined;
        this.setQueue(EMPTY_BANNER_QUEUE);
        this.changed();
    }

    /** The notification whose banner is on screen; undefined when none is. */
    banner(): Notification | undefined {
        return this.queue.shown?.notification;
    }

    /** The notifications list behind the bell, newest first. */
    notifications(): List<Notification> {
        return this.listed;
    }

    /** How many notifications in the list are unread. */
    unreadCount(): Count {
        return unreadCount(this.listed);
    }

    /** Whether any notification is unread, so the bell shows its marker. */
    hasUnread(): boolean {
        return hasUnread(this.listed);
    }

    /**
     * Calls back whenever the banner or the list changes, until stopped. The shell reads
     * {@link banner}, {@link notifications} and {@link hasUnread} then.
     */
    watch(listener: () => void): ISubscription {
        this.listeners = [...this.listeners, listener];
        return {
            stop: (): void => {
                this.listeners = this.listeners.filter((known) => known !== listener);
            },
        };
    }

    /**
     * Tells the centre what the screen in view shows, such as an order's tracking screen, or
     * undefined for nothing in particular. It raises no banner about that, and drops those
     * waiting.
     */
    showing(target: NotificationTarget | undefined): void {
        this.inView = target;
        const now = this.parts.clock.now();
        const followed = followView(this.queue, now, target);
        this.updateQueue(followed);
    }

    /**
     * Taps the banner on screen: it goes, its notification is read, and what it opens is given
     * back for the shell to open. Undefined when no banner is on screen.
     */
    async openBanner(): Promise<NotificationTarget | undefined> {
        const notification = this.banner();
        if (notification === undefined) {
            return undefined;
        }
        this.dismissBanner();
        return this.open(notification.id);
    }

    /** Takes the banner on screen away, as when it is swiped away; the next one shows. */
    dismissBanner(): void {
        const now = this.parts.clock.now();
        const dismissed = dismissBanner(this.queue, now, this.inView);
        this.updateQueue(dismissed);
    }

    /**
     * Taps a notification in the list: it is read, and what it opens is given back. Undefined
     * when it is not listed.
     */
    async open(id: NotificationId): Promise<NotificationTarget | undefined> {
        const notification = this.listed.find((listed) => listed.id === id);
        if (notification === undefined) {
            return undefined;
        }
        if (!notification.isRead) {
            const read = notification.asRead();
            this.listed = markReadInList(this.listed, id);
            this.changed();
            await this.enqueue(async () => {
                await this.parts.list.put(read);
            });
        }
        return notification.target();
    }

    /** Empties the list and takes the banners away, at sign-out, account deletion and reset. */
    async clear(): Promise<void> {
        this.listed = List();
        this.setQueue(EMPTY_BANNER_QUEUE);
        this.changed();
        await this.enqueue(async () => {
            await this.parts.list.clear();
        });
    }

    private async receive(received: IReceivedNotification): Promise<void> {
        const { notification } = received;
        const settings = await this.parts.settings.read();
        const kind = notification.kind();
        const isAllowed = settings.allows(kind);
        if (!isAllowed || isListed(this.listed, notification.id)) {
            return;
        }
        this.listed = addToList(this.listed, notification);
        if (!received.didArriveWhileClosed) {
            const now = this.parts.clock.now();
            const queued = queueBanner(this.queue, notification, now, this.inView);
            this.setQueue(queued);
        }
        this.changed();
        await this.parts.list.put(notification);
    }

    /**
     * Runs a step after the ones asked for before it, so storage changes keep their order. A step
     * that fails rejects its own promise and leaves the later ones to run.
     */
    private enqueue(step: () => Promise<void>): Promise<void> {
        const done = this.work.then(step);
        this.work = done.catch(() => undefined);
        return done;
    }

    /** Puts a queue in place and tells the listeners when its banner changed. */
    private updateQueue(queue: IBannerQueue): void {
        const previous = this.queue;
        this.setQueue(queue);
        if (queue !== previous) {
            this.changed();
        }
    }

    /** Puts a queue in place, waking when its banner's time is up. */
    private setQueue(queue: IBannerQueue): void {
        const previous = this.queue.shown;
        this.queue = queue;
        if (queue.shown === previous) {
            return;
        }
        this.bannerWakeUp?.cancel();
        this.bannerWakeUp = undefined;
        const shown = queue.shown;
        if (shown !== null) {
            this.bannerWakeUp = this.parts.scheduler.wakeAt(shown.until, () => {
                this.expire();
            });
        }
    }

    private expire(): void {
        this.bannerWakeUp = undefined;
        const now = this.parts.clock.now();
        const expired = expireBanner(this.queue, now, this.inView);
        this.updateQueue(expired);
    }

    private changed(): void {
        this.listeners.forEach((listener) => {
            listener();
        });
    }
}
