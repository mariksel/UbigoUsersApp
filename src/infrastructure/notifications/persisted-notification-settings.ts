import type { IPersistedRecord } from '../system/fake-backend/store-definition';
import { isStoredObject } from '../system/fake-backend/stored-object';

/** The schema version this release writes notification settings at. */
export const SETTINGS_SCHEMA_VERSION = 1;

/** The key of the one record the `notification-settings` store holds. */
export const SETTINGS_KEY = 'settings';

/**
 * The customer's two notification settings as the device keeps them, in the
 * `notification-settings` store of `ubigo-device` (docs/design/data/persistence.md).
 */
export interface IPersistedNotificationSettings extends IPersistedRecord {
    /** Always `settings`: the store holds one record. */
    readonly key: string;
    /** Whether order updates notify. */
    readonly isOrderUpdatesOn: boolean;
    /** Whether support replies notify. */
    readonly isSupportMessagesOn: boolean;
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
        typeof value['isSupportMessagesOn'] === 'boolean'
    );
}
