import type { ISubscription } from '../system/subscription';
import type { PushPermission } from './push-permission';
import type { IReceivedNotification } from './received-notification';

/**
 * The device receiving push notifications about the customer's orders and support replies
 * (docs/design/modules/notifications.md). The fake, `FakePushNotifications`, watches the Orders
 * and Support fakes and grants permission; a real provider is chosen in I05.
 */
export abstract class PushNotifications {
    /** Asks the device to allow notifications. The fake always grants it. */
    abstract requestPermission(): Promise<PushPermission>;

    /**
     * Calls back with each notification as the device receives it, those that came while the
     * app was closed first.
     */
    abstract watch(listener: (received: IReceivedNotification) => void): ISubscription;
}
