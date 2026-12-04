import type { Provider } from '@angular/core';

import { NotificationListStore } from '../../application-core/notifications/notification-list-store';
import { NotificationSettingsStore } from '../../application-core/notifications/notification-settings-store';
import { PushNotifications } from '../../application-core/notifications/push-notifications';
import { OrdersApi } from '../../application-core/orders/orders-api';
import { SoldOutApi } from '../../application-core/orders/sold-out-api';
import { DriverChatApi } from '../../application-core/support/driver-chat-api';
import { SupportChatApi } from '../../application-core/support/support-chat-api';
import { Clock } from '../../application-core/system/time/clock';
import { Scheduler } from '../../application-core/system/time/scheduler';
import { NotificationCentre } from '../../application/notifications/notification-centre';
import { FakeMembershipApi } from '../../infrastructure/membership/fake-membership-api';
import { FakeNewsFeed } from '../../infrastructure/notifications/fake-news-feed';
import { FakeOrderFacts } from '../../infrastructure/notifications/fake-order-facts';
import { FakePushNotifications } from '../../infrastructure/notifications/fake-push-notifications';
import { IndexedDbNotificationListStore } from '../../infrastructure/notifications/indexed-db-notification-list-store';
import { IndexedDbNotificationSettingsStore } from '../../infrastructure/notifications/indexed-db-notification-settings-store';
import { FakeDeliveryPartsApi } from '../../infrastructure/orders/fake-delivery-parts-api';
import { FakeOrdersApi } from '../../infrastructure/orders/fake-orders-api';
import { IndexedDbFakeBackendData } from '../../infrastructure/system/fake-backend/indexed-db-fake-backend-data';

/**
 * Binds Notifications' ports (docs/design/modules/notifications.md): the fake push service, which
 * watches the Orders and Support fakes and reads the news of credits, the membership, problem
 * reports and group orders, and the two device stores. It also provides the `NotificationCentre`
 * the shell renders the banner and the bell from; the fake backend's app initializer starts it
 * once the clock is loaded. Needs System's fake backend, Clock and Scheduler, Orders' ports and
 * fakes, Support's chats and the Membership fake.
 */
export const NOTIFICATIONS_PROVIDERS: readonly Provider[] = [
    {
        provide: FakeOrderFacts,
        useFactory: (
            backend: IndexedDbFakeBackendData,
            orders: FakeOrdersApi,
            parts: FakeDeliveryPartsApi,
            clock: Clock,
        ): FakeOrderFacts => new FakeOrderFacts(backend, orders, parts, clock),
        deps: [IndexedDbFakeBackendData, FakeOrdersApi, FakeDeliveryPartsApi, Clock],
    },
    {
        provide: FakeNewsFeed,
        useFactory: (
            backend: IndexedDbFakeBackendData,
            clock: Clock,
            scheduler: Scheduler,
            orders: FakeOrdersApi,
            membership: FakeMembershipApi,
            orderFacts: FakeOrderFacts,
        ): FakeNewsFeed =>
            new FakeNewsFeed({ backend, clock, scheduler, orders, membership, orderFacts }),
        deps: [
            IndexedDbFakeBackendData,
            Clock,
            Scheduler,
            FakeOrdersApi,
            FakeMembershipApi,
            FakeOrderFacts,
        ],
    },
    {
        provide: PushNotifications,
        useFactory: (
            orders: OrdersApi,
            soldOut: SoldOutApi,
            support: SupportChatApi,
            driverChat: DriverChatApi,
            orderFacts: FakeOrderFacts,
            news: FakeNewsFeed,
        ): PushNotifications =>
            new FakePushNotifications({ orders, soldOut, support, driverChat, orderFacts, news }),
        deps: [OrdersApi, SoldOutApi, SupportChatApi, DriverChatApi, FakeOrderFacts, FakeNewsFeed],
    },
    {
        provide: NotificationSettingsStore,
        useFactory: (backend: IndexedDbFakeBackendData): NotificationSettingsStore =>
            new IndexedDbNotificationSettingsStore(backend),
        deps: [IndexedDbFakeBackendData],
    },
    {
        provide: NotificationListStore,
        useFactory: (backend: IndexedDbFakeBackendData): NotificationListStore =>
            new IndexedDbNotificationListStore(backend),
        deps: [IndexedDbFakeBackendData],
    },
    {
        provide: NotificationCentre,
        useFactory: (
            push: PushNotifications,
            settings: NotificationSettingsStore,
            list: NotificationListStore,
            clock: Clock,
            scheduler: Scheduler,
        ): NotificationCentre =>
            new NotificationCentre({ push, settings, list, clock, scheduler }),
        deps: [
            PushNotifications,
            NotificationSettingsStore,
            NotificationListStore,
            Clock,
            Scheduler,
        ],
    },
];
