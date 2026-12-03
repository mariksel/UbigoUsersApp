import { PushPermission } from '../../application-core/notifications/push-permission';
import { PushNotifications } from '../../application-core/notifications/push-notifications';
import type { IReceivedNotification } from '../../application-core/notifications/received-notification';
import type { OrdersApi } from '../../application-core/orders/orders-api';
import type { ISubscription } from '../../application-core/system/subscription';
import type { SupportChatApi } from '../../application-core/support/support-chat-api';
import type { Notification } from '../../domain/notifications/notification';
import { notificationOfArrival, notificationOfOrderChange } from './notification-rules';

/**
 * The device receiving push notifications while the fakes are bound (FND-27): it watches the
 * Orders and Support backends and turns each change that notifies into a notification, as the
 * backend's push would. Changes that came while the app was closed arrive marked so, to be listed
 * without a banner. It grants permission without asking the device; asking is added with the
 * real provider in I05 (FND-35).
 */
export class FakePushNotifications extends PushNotifications {
    constructor(
        private readonly orders: OrdersApi,
        private readonly support: SupportChatApi,
    ) {
        super();
    }

    requestPermission(): Promise<PushPermission> {
        return Promise.resolve(PushPermission.Granted);
    }

    watch(listener: (received: IReceivedNotification) => void): ISubscription {
        const receive = (notification: Notification | undefined, isCatchUp: boolean): void => {
            if (notification !== undefined) {
                listener({ notification, didArriveWhileClosed: isCatchUp });
            }
        };
        const orderChanges = this.orders.watchOrders((change) => {
            const notification = notificationOfOrderChange(change);
            receive(notification, change.isCatchUp);
        });
        const messages = this.support.watchMessages((arrival) => {
            const notification = notificationOfArrival(arrival);
            receive(notification, arrival.isCatchUp);
        });
        return {
            stop: (): void => {
                orderChanges.stop();
                messages.stop();
            },
        };
    }
}
