import { afterEach, describe, expect, it } from 'vitest';

import { NotificationEvent } from '../../domain/notifications/notification-event';
import { NotificationKind } from '../../domain/notifications/notification-kind';
import { NotificationSettings } from '../../domain/notifications/notification-settings';
import { sampleNotification } from '../../domain/notifications/notification.testing';
import type { ITestFakeBackend } from '../system/fake-backend/fake-backend.testing';
import { testFakeBackend } from '../system/fake-backend/fake-backend.testing';
import type { IndexedDbFakeBackendData } from '../system/fake-backend/indexed-db-fake-backend-data';
import { IndexedDbNotificationListStore } from './indexed-db-notification-list-store';
import { IndexedDbNotificationSettingsStore } from './indexed-db-notification-settings-store';

const ACCEPTED = sampleNotification(NotificationEvent.OrderAccepted, 'n-1', 10);
const DECLINED = sampleNotification(NotificationEvent.OrderDeclined, 'n-2', 30);
const REPLY = sampleNotification(NotificationEvent.SupportReply, 'n-3', 20);

const OPENED: IndexedDbFakeBackendData[] = [];

/** A fake backend for a test, over fresh storage or the storage given. */
function opened(factory?: ITestFakeBackend['factory']): ITestFakeBackend {
    const fake = testFakeBackend(factory);
    OPENED.push(fake.backend);
    return fake;
}

afterEach(async () => {
    const closing = OPENED.splice(0).map((backend) => backend.close());
    await Promise.all(closing);
});

describe('the notification settings on the device', () => {
    it('are all on until changed', async () => {
        const { backend } = opened();
        const store = new IndexedDbNotificationSettingsStore(backend);

        const settings = await store.read();

        expect(settings).toBe(NotificationSettings.defaults);
    });

    it('keep a change across a restart', async () => {
        const first = opened();
        const store = new IndexedDbNotificationSettingsStore(first.backend);
        const changed = NotificationSettings.defaults
            .withKind(NotificationKind.OrderUpdates, false)
            .withKind(NotificationKind.MoneyAndMembership, false)
            .withKind(NotificationKind.GroupOrders, false);
        await store.save(changed);
        await first.backend.close();

        const second = opened(first.factory);
        const restarted = new IndexedDbNotificationSettingsStore(second.backend);
        const settings = await restarted.read();

        expect(settings).toEqual(changed);
    });

    it('are on again after a reset', async () => {
        const { backend } = opened();
        const store = new IndexedDbNotificationSettingsStore(backend);
        const changed = NotificationSettings.defaults.withKind(
            NotificationKind.SupportMessages,
            false,
        );
        await store.save(changed);

        await backend.reset();

        const settings = await store.read();
        expect(settings).toBe(NotificationSettings.defaults);
    });
});

describe('the notifications list on the device', () => {
    it('is empty at first', async () => {
        const { backend } = opened();
        const store = new IndexedDbNotificationListStore(backend);

        const list = await store.readAll();

        expect(list.size).toBe(0);
    });

    it('keeps every notification, newest first, read or not, across a restart', async () => {
        const first = opened();
        const store = new IndexedDbNotificationListStore(first.backend);
        const read = REPLY.asRead();
        await store.put(ACCEPTED);
        await store.put(DECLINED);
        await store.put(read);
        await first.backend.close();

        const second = opened(first.factory);
        const restarted = new IndexedDbNotificationListStore(second.backend);
        const list = await restarted.readAll();

        const kept = list.toArray();
        expect(kept).toEqual([DECLINED, read, ACCEPTED]);
    });

    it('replaces a notification with the same ID, as when it is read', async () => {
        const { backend } = opened();
        const store = new IndexedDbNotificationListStore(backend);
        await store.put(ACCEPTED);
        const read = ACCEPTED.asRead();

        await store.put(read);

        const list = await store.readAll();
        const kept = list.toArray();
        expect(kept).toEqual([read]);
    });

    it('is emptied when cleared', async () => {
        const { backend } = opened();
        const store = new IndexedDbNotificationListStore(backend);
        await store.put(ACCEPTED);
        await store.put(REPLY);

        await store.clear();

        const list = await store.readAll();
        expect(list.size).toBe(0);
    });

    it('is emptied at a reset', async () => {
        const { backend } = opened();
        const store = new IndexedDbNotificationListStore(backend);
        await store.put(ACCEPTED);

        await backend.reset();

        const list = await store.readAll();
        expect(list.size).toBe(0);
    });
});
