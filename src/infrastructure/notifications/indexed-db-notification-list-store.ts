import { List } from 'immutable';

import { NotificationListStore } from '../../application-core/notifications/notification-list-store';
import { addToList } from '../../application-core/notifications/notification-list';
import { Notification } from '../../domain/notifications/notification';
import { toNotificationId } from '../../domain/notifications/notification-id';
import { toGroupOrderId } from '../../domain/group-orders/group-order-id';
import { toConversationId } from '../../domain/support/conversation-id';
import { toOrderId } from '../../domain/system/ids/order-id';
import { toMoney } from '../../domain/system/money/numbers';
import { Duration } from '../../domain/system/time/duration';
import type { FakeStore } from '../system/fake-backend/fake-store';
import type { IndexedDbFakeBackendData } from '../system/fake-backend/indexed-db-fake-backend-data';
import { StorageDatabase } from '../system/fake-backend/storage-database';
import type { IStoreDefinition } from '../system/fake-backend/store-definition';
import { fromIsoTime, toIsoTime } from '../system/time/iso-time';
import type { IPersistedNotification } from './persisted-notification';
import {
    eventOf,
    isPersistedNotification,
    NOTIFICATION_MIGRATIONS,
    NOTIFICATION_SCHEMA_VERSION,
    reasonOf,
    refundMethodOf,
} from './persisted-notification';

/**
 * The device's `notifications` store: the list behind the home bell, empty at first and after a
 * reset, sign-out or account deletion (FND-40).
 */
export const NOTIFICATIONS_STORE: IStoreDefinition<IPersistedNotification> = {
    database: StorageDatabase.Device,
    name: 'notifications',
    schemaVersion: NOTIFICATION_SCHEMA_VERSION,
    seedVersion: 1,
    keyOf: (record) => record.id,
    seed: () => [],
    migrations: NOTIFICATION_MIGRATIONS,
    isRecord: isPersistedNotification,
};

/** A notification as the device keeps it. */
export function toPersistedNotification(notification: Notification): IPersistedNotification {
    return {
        schemaVersion: NOTIFICATION_SCHEMA_VERSION,
        id: notification.id,
        event: notification.event,
        receivedAt: toIsoTime(notification.receivedAt),
        orderId: notification.orderId,
        conversationId: notification.conversationId,
        restaurantName: notification.restaurantName,
        preparationMilliseconds: notification.preparationTime?.milliseconds ?? null,
        reason: notification.reason,
        message: notification.message,
        amount: notification.amount,
        dueAt: notification.dueAt === null ? null : toIsoTime(notification.dueAt),
        personName: notification.personName,
        groupOrderId: notification.groupOrderId,
        refundMethod: notification.refundMethod,
        isRead: notification.isRead,
    };
}

/** A kept notification as the domain's. */
export function fromPersistedNotification(record: IPersistedNotification): Notification {
    const { orderId, conversationId, preparationMilliseconds, amount, dueAt, groupOrderId } =
        record;
    const reason = reasonOf(record.reason);
    return Notification.create({
        id: toNotificationId(record.id),
        event: eventOf(record.event),
        receivedAt: fromIsoTime(record.receivedAt),
        orderId: orderId === null ? null : toOrderId(orderId),
        conversationId: conversationId === null ? null : toConversationId(conversationId),
        restaurantName: record.restaurantName,
        preparationTime:
            preparationMilliseconds === null
                ? null
                : Duration.ofMilliseconds(preparationMilliseconds),
        reason,
        message: record.message,
        amount: amount === null ? null : toMoney(amount),
        dueAt: dueAt === null ? null : fromIsoTime(dueAt),
        personName: record.personName,
        groupOrderId: groupOrderId === null ? null : toGroupOrderId(groupOrderId),
        refundMethod: refundMethodOf(record.refundMethod),
        isRead: record.isRead,
    });
}

/** Keeps the notifications list on the device, in `ubigo-device`. */
export class IndexedDbNotificationListStore extends NotificationListStore {
    private readonly store: FakeStore<IPersistedNotification>;

    constructor(backend: IndexedDbFakeBackendData) {
        super();
        this.store = backend.store(NOTIFICATIONS_STORE);
    }

    async readAll(): Promise<List<Notification>> {
        const records = await this.store.getAll();
        const notifications = records.map(fromPersistedNotification);
        const empty = List<Notification>();
        return notifications.reduce(addToList, empty);
    }

    async put(notification: Notification): Promise<void> {
        const record = toPersistedNotification(notification);
        await this.store.put(record);
    }

    async clear(): Promise<void> {
        const records = await this.store.getAll();
        const deletes = records.map(async (record) => {
            await this.store.delete(record.id);
        });
        await Promise.all(deletes);
    }
}
