import { NotificationSettingsStore } from '../../application-core/notifications/notification-settings-store';
import { NotificationSettings } from '../../domain/notifications/notification-settings';
import type { FakeStore } from '../system/fake-backend/fake-store';
import type { IndexedDbFakeBackendData } from '../system/fake-backend/indexed-db-fake-backend-data';
import { StorageDatabase } from '../system/fake-backend/storage-database';
import type { IStoreDefinition } from '../system/fake-backend/store-definition';
import type { IPersistedNotificationSettings } from './persisted-notification-settings';
import {
    isPersistedNotificationSettings,
    SETTINGS_KEY,
    SETTINGS_MIGRATIONS,
    SETTINGS_SCHEMA_VERSION,
} from './persisted-notification-settings';

/**
 * The device's `notification-settings` store: empty, meaning every kind on, until the customer
 * changes a setting, and again after a reset.
 */
export const NOTIFICATION_SETTINGS_STORE: IStoreDefinition<IPersistedNotificationSettings> = {
    database: StorageDatabase.Device,
    name: 'notification-settings',
    schemaVersion: SETTINGS_SCHEMA_VERSION,
    seedVersion: 1,
    keyOf: (record) => record.key,
    seed: () => [],
    migrations: SETTINGS_MIGRATIONS,
    isRecord: isPersistedNotificationSettings,
};

/** Keeps the notification settings on the device, in `ubigo-device`. */
export class IndexedDbNotificationSettingsStore extends NotificationSettingsStore {
    private readonly store: FakeStore<IPersistedNotificationSettings>;

    constructor(backend: IndexedDbFakeBackendData) {
        super();
        this.store = backend.store(NOTIFICATION_SETTINGS_STORE);
    }

    async read(): Promise<NotificationSettings> {
        const record = await this.store.get(SETTINGS_KEY);
        if (record === undefined) {
            return NotificationSettings.defaults;
        }
        return NotificationSettings.create({
            isOrderUpdatesOn: record.isOrderUpdatesOn,
            isSupportMessagesOn: record.isSupportMessagesOn,
            isMoneyAndMembershipOn: record.isMoneyAndMembershipOn,
            isGroupOrdersOn: record.isGroupOrdersOn,
        });
    }

    async save(settings: NotificationSettings): Promise<void> {
        await this.store.put({
            schemaVersion: SETTINGS_SCHEMA_VERSION,
            key: SETTINGS_KEY,
            isOrderUpdatesOn: settings.isOrderUpdatesOn,
            isSupportMessagesOn: settings.isSupportMessagesOn,
            isMoneyAndMembershipOn: settings.isMoneyAndMembershipOn,
            isGroupOrdersOn: settings.isGroupOrdersOn,
        });
    }
}
