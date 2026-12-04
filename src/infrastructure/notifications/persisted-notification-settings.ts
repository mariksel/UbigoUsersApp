import type { IPersistedRecord, IStoreMigration } from '../system/fake-backend/store-definition';
import type { StoredObject } from '../system/fake-backend/stored-object';
import { isStoredObject } from '../system/fake-backend/stored-object';

/**
 * The schema version this release writes notification settings at. Version 2 added the money and
 * membership setting and the group orders one (FND-100, answering U193).
 */
export const SETTINGS_SCHEMA_VERSION = 2;

/** The key of the one record the `notification-settings` store holds. */
export const SETTINGS_KEY = 'settings';

/**
 * The customer's notification settings as the device keeps them, in the
 * `notification-settings` store of `ubigo-device` (docs/design/data/persistence.md).
 */
export interface IPersistedNotificationSettings extends IPersistedRecord {
    /** Always `settings`: the store holds one record. */
    readonly key: string;
    /** Whether order updates notify. */
    readonly isOrderUpdatesOn: boolean;
    /** Whether support replies notify. */
    readonly isSupportMessagesOn: boolean;
    /** Whether credits, refunds and the membership notify. */
    readonly isMoneyAndMembershipOn: boolean;
    /** Whether group order news notifies. */
    readonly isGroupOrdersOn: boolean;
}

/** Whether a stored value is the settings, at this release's schema version. */
export function isPersistedNotificationSettings(
    value: unknown,
): value is IPersistedNotificationSettings {
    return (
        isStoredObject(value) &&
        value['schemaVersion'] === SETTINGS_SCHEMA_VERSION &&
        value['key'] === SETTINGS_KEY &&
        typeof value['isOrderUpdatesOn'] === 'boolean' &&
        typeof value['isSupportMessagesOn'] === 'boolean' &&
        typeof value['isMoneyAndMembershipOn'] === 'boolean' &&
        typeof value['isGroupOrdersOn'] === 'boolean'
    );
}

/**
 * Reads version 1 settings, of order updates and support replies only, as version 2: the two
 * settings added since start on, as they do on first launch, and the two kept stay as they were.
 */
const fromVersionOne = (record: StoredObject): StoredObject => ({
    ...record,
    isMoneyAndMembershipOn: true,
    isGroupOrdersOn: true,
});

/** The notification settings store's migration chain, from version 1. */
export const SETTINGS_MIGRATIONS: readonly IStoreMigration[] = [
    { fromVersion: 1, migrate: fromVersionOne },
];
