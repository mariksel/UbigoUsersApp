import { List } from 'immutable';

import { NotificationListStore } from '../../application-core/notifications/notification-list-store';
import { NotificationSettingsStore } from '../../application-core/notifications/notification-settings-store';
import { PushNotifications } from '../../application-core/notifications/push-notifications';
import { PushPermission } from '../../application-core/notifications/push-permission';
import type { IReceivedNotification } from '../../application-core/notifications/received-notification';
import type { ISubscription } from '../../application-core/system/subscription';
import type { Notification } from '../../domain/notifications/notification';
import { NotificationSettings } from '../../domain/notifications/notification-settings';

/** A push service for tests, which delivers what a test sends it. */
export class TestPushNotifications extends PushNotifications {
    private listeners: readonly ((received: IReceivedNotification) => void)[] = [];
    private asked = 0;

    /** How many times permission was asked for. */
    get permissionRequests(): number {
        return this.asked;
    }

    /** How many are watching. */
    get watcherCount(): number {
        return this.listeners.length;
    }

    /** Delivers a notification, as arriving now or while the app was closed. */
    send(notification: Notification, didArriveWhileClosed = false): void {
        this.listeners.forEach((listener) => {
            listener({ notification, didArriveWhileClosed });
        });
    }

    requestPermission(): Promise<PushPermission> {
        this.asked += 1;
        return Promise.resolve(PushPermission.Granted);
    }

    watch(listener: (received: IReceivedNotification) => void): ISubscription {
        this.listeners = [...this.listeners, listener];
        return {
            stop: (): void => {
                this.listeners = this.listeners.filter((known) => known !== listener);
            },
        };
    }
}

/** Notification settings kept in memory, for tests. */
export class MemoryNotificationSettingsStore extends NotificationSettingsStore {
    private settings = NotificationSettings.defaults;

    read(): Promise<NotificationSettings> {
        return Promise.resolve(this.settings);
    }

    save(settings: NotificationSettings): Promise<void> {
        this.settings = settings;
        return Promise.resolve();
    }
}

/** A notifications list kept in memory, for tests. */
export class MemoryNotificationListStore extends NotificationListStore {
    private kept = List<Notification>();
    private shouldFailNextPut = false;

    /** What it keeps, in the order kept. */
    get notifications(): List<Notification> {
        return this.kept;
    }

    /** Makes the next put fail, as a full device would. */
    failNextPut(): void {
        this.shouldFailNextPut = true;
    }

    readAll(): Promise<List<Notification>> {
        return Promise.resolve(this.kept);
    }

    put(notification: Notification): Promise<void> {
        if (this.shouldFailNextPut) {
            this.shouldFailNextPut = false;
            const full = new Error('The device is full.');
            return Promise.reject(full);
        }
        const others = this.kept.filter((kept) => kept.id !== notification.id);
        this.kept = others.push(notification);
        return Promise.resolve();
    }

    clear(): Promise<void> {
        this.kept = List();
        return Promise.resolve();
    }
}
