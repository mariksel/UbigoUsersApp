import type { List } from 'immutable';

import type { Notification } from '../../domain/notifications/notification';

/**
 * Keeps the notifications list behind the home bell on the device, in `ubigo-device`, with which
 * are unread (FND-40, docs/design/data/persistence.md). Cleared at sign-out, account deletion and
 * reset.
 */
export abstract class NotificationListStore {
    /** Every notification kept, newest first. */
    abstract readAll(): Promise<List<Notification>>;

    /** Keeps a notification, replacing one with the same ID. */
    abstract put(notification: Notification): Promise<void>;

    /** Empties the list. */
    abstract clear(): Promise<void>;
}
