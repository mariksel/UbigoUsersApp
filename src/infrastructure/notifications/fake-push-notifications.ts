import { PushPermission } from '../../application-core/notifications/push-permission';
import { PushNotifications } from '../../application-core/notifications/push-notifications';
import type { IReceivedNotification } from '../../application-core/notifications/received-notification';
import type { IOrderChange } from '../../application-core/orders/order-change';
import type { OrdersApi } from '../../application-core/orders/orders-api';
import type { SoldOutApi } from '../../application-core/orders/sold-out-api';
import type { ISoldOutChange } from '../../application-core/orders/sold-out-items';
import type { DriverChatApi } from '../../application-core/support/driver-chat-api';
import type { ISubscription } from '../../application-core/system/subscription';
import type { SupportChatApi } from '../../application-core/support/support-chat-api';
import type { Notification } from '../../domain/notifications/notification';
import { OrderStatus } from '../../domain/orders/order-status';
import type { FakeNewsFeed } from './fake-news-feed';
import type { FakeOrderFacts } from './fake-order-facts';
import {
    notificationOfArrival,
    notificationOfOrderChange,
    notificationOfSoldOut,
} from './notification-rules';

/** What the fake push service watches and reads. */
export interface IPushSources {
    /** The Orders backend, whose order changes notify. */
    readonly orders: OrdersApi;
    /** The Orders backend's sold-out prompts. */
    readonly soldOut: Pick<SoldOutApi, 'watchPrompts'>;
    /** The Support backend's chat, whose replies notify. */
    readonly support: SupportChatApi;
    /** The Support backend's chat with the driver, whose messages notify. */
    readonly driverChat: Pick<DriverChatApi, 'watchDriverMessages'>;
    /** What it reads of an order besides its change. */
    readonly orderFacts: Pick<FakeOrderFacts, 'isScheduled' | 'restaurantNameOf'>;
    /** The news it finds by reading credits, the membership, problem reports and group orders. */
    readonly news: Pick<FakeNewsFeed, 'watch'>;
}

/**
 * The device receiving push notifications while the fakes are bound (FND-27): it watches the
 * Orders and Support backends and turns each change that notifies into a notification, as the
 * backend's push would, and reads the news of credits, the membership, problem reports and group
 * orders (FND-100, answering U192). Changes that came while the app was closed arrive marked so,
 * to be listed without a banner. What it must read before telling, such as whether an order was
 * scheduled, it tells in the order the changes came. It grants permission without asking the
 * device; asking is added with the real provider in I05 (FND-35).
 */
export class FakePushNotifications extends PushNotifications {
    constructor(private readonly sources: IPushSources) {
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
        let work = Promise.resolve();
        const later = (step: () => Promise<void>): void => {
            work = work.then(step).catch(() => undefined);
        };
        const { orders, soldOut, support, driverChat, news } = this.sources;
        const subscriptions = [
            orders.watchOrders((change) => {
                later(() => this.tellOrderChange(change, receive));
            }),
            soldOut.watchPrompts((change) => {
                later(() => this.tellSoldOut(change, receive));
            }),
            support.watchMessages((arrival) => {
                const notification = notificationOfArrival(arrival);
                receive(notification, arrival.isCatchUp);
            }),
            driverChat.watchDriverMessages((arrival) => {
                const notification = notificationOfArrival(arrival);
                receive(notification, arrival.isCatchUp);
            }),
            news.watch(receive),
        ];
        return {
            stop: (): void => {
                subscriptions.forEach((subscription) => {
                    subscription.stop();
                });
            },
        };
    }

    /**
     * Tells an order's change, as a scheduled order's acceptance when it was scheduled. A part of
     * a combined delivery its restaurant declined is told by the news feed when it answers.
     */
    private async tellOrderChange(
        change: IOrderChange,
        receive: (notification: Notification | undefined, isCatchUp: boolean) => void,
    ): Promise<void> {
        const { orderFacts } = this.sources;
        const orderId = change.snapshot.order.id;
        const isAccepted = change.status === OrderStatus.Preparing;
        const isScheduled = isAccepted && (await orderFacts.isScheduled(orderId));
        const notification = notificationOfOrderChange(change, isScheduled);
        receive(notification, change.isCatchUp);
    }

    /** Tells a sold-out prompt raised, with the order's restaurant. */
    private async tellSoldOut(
        change: ISoldOutChange,
        receive: (notification: Notification | undefined, isCatchUp: boolean) => void,
    ): Promise<void> {
        const restaurantName = await this.sources.orderFacts.restaurantNameOf(
            change.prompt.orderId,
        );
        const notification = notificationOfSoldOut(change, restaurantName);
        receive(notification, false);
    }
}
