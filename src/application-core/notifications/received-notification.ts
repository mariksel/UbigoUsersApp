import type { Notification } from '../../domain/notifications/notification';

/** A push notification as the device received it. */
export interface IReceivedNotification {
    /** The notification, unread. */
    readonly notification: Notification;
    /**
     * Whether it came while the app was closed: it is then listed, but raises no banner
     * (docs/design/integrations/fake-backend.md#notifications-as-banners).
     */
    readonly didArriveWhileClosed: boolean;
}
