import type { NotificationSettings } from '../../domain/notifications/notification-settings';

/**
 * Keeps the customer's two notification settings on the device, in `ubigo-device`
 * (docs/design/data/persistence.md). Both are on until changed, and after a reset.
 */
export abstract class NotificationSettingsStore {
    /** The settings, or the defaults when none are kept. */
    abstract read(): Promise<NotificationSettings>;

    /** Keeps the settings. */
    abstract save(settings: NotificationSettings): Promise<void>;
}
