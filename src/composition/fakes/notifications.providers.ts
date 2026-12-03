import type { Provider } from '@angular/core';

import { NotificationListStore } from '../../application-core/notifications/notification-list-store';
import { NotificationSettingsStore } from '../../application-core/notifications/notification-settings-store';
import { PushNotifications } from '../../application-core/notifications/push-notifications';
import { OrdersApi } from '../../application-core/orders/orders-api';
import { SupportChatApi } from '../../application-core/support/support-chat-api';
import { Clock } from '../../application-core/system/time/clock';
import { Scheduler } from '../../application-core/system/time/scheduler';
import { NotificationCentre } from '../../application/notifications/notification-centre';
import { FakePushNotifications } from '../../infrastructure/notifications/fake-push-notifications';
import { IndexedDbNotificationListStore } from '../../infrastructure/notifications/indexed-db-notification-list-store';
import { IndexedDbNotificationSettingsStore } from '../../infrastructure/notifications/indexed-db-notification-settings-store';
import { IndexedDbFakeBackendData } from '../../infrastructure/system/fake-backend/indexed-db-fake-backend-data';

/**
 * Binds Notifications' ports (docs/design/modules/notifications.md): the fake push service, which
 * watches the Orders and Support fakes, and the two device stores. It also provides the
 * `NotificationCentre` the shell renders the banner and the bell from; the fake backend's app
 * initializer starts it once the clock is loaded. Needs System's fake backend, Clock and
 * Scheduler, Orders' `OrdersApi` and Support's `SupportChatApi`.
 */
export const NOTIFICATIONS_PROVIDERS: readonly Provider[] = [
    {
        provide: PushNotifications,
        useFactory: (orders: OrdersApi, support: SupportChatApi): PushNotifications =>
            new FakePushNotifications(orders, support),
        deps: [OrdersApi, SupportChatApi],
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
