import { ApplicationInitStatus } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { SessionStore } from '../../application-core/account/session-store';
import { NotificationListStore } from '../../application-core/notifications/notification-list-store';
import { NotificationSettingsStore } from '../../application-core/notifications/notification-settings-store';
import { PushNotifications } from '../../application-core/notifications/push-notifications';
import { DeliveryPartsApi } from '../../application-core/orders/delivery-parts-api';
import { OrderArrangementsApi } from '../../application-core/orders/order-arrangements-api';
import { OrdersApi } from '../../application-core/orders/orders-api';
import { RatingsApi } from '../../application-core/ratings/ratings-api';
import { DriverChatApi } from '../../application-core/support/driver-chat-api';
import { SupportChatApi } from '../../application-core/support/support-chat-api';
import { FixedRandomSource } from '../../application-core/system/randomness/fixed-random-source.testing';
import { RandomSource } from '../../application-core/system/randomness/random-source';
import { Clock } from '../../application-core/system/time/clock';
import { ManualClock } from '../../application-core/system/time/manual-clock.testing';
import { ManualScheduler } from '../../application-core/system/time/manual-scheduler.testing';
import { Scheduler } from '../../application-core/system/time/scheduler';
import { NotificationCentre } from '../../application/notifications/notification-centre';
import { IndexedDbSessionStore } from '../../infrastructure/account/indexed-db-session-store';
import { DEMO_CUSTOMER_ID } from '../../infrastructure/account/persisted-account';
import { FakeSignedInCustomer } from '../../infrastructure/account/signed-in-customer';
import { FakePushNotifications } from '../../infrastructure/notifications/fake-push-notifications';
import { IndexedDbNotificationListStore } from '../../infrastructure/notifications/indexed-db-notification-list-store';
import { IndexedDbNotificationSettingsStore } from '../../infrastructure/notifications/indexed-db-notification-settings-store';
import { FakeRatingsApi } from '../../infrastructure/ratings/fake-ratings-api';
import {
    StubDeliveryPartsApi,
    StubOrderArrangementsApi,
} from '../../infrastructure/ratings/stub-orders.testing';
import { FakeRatingTallies } from '../../infrastructure/restaurants/fake-rating-tallies';
import { FakeReviews } from '../../infrastructure/restaurants/fake-reviews';
import { FakeDriverChatApi } from '../../infrastructure/support/fake-driver-chat-api';
import { FakeSupportChatApi } from '../../infrastructure/support/fake-support-chat-api';
import { StubOrdersApi } from '../../infrastructure/support/stub-orders.testing';
import { testFakeBackend } from '../../infrastructure/system/fake-backend/fake-backend.testing';
import { IndexedDbFakeBackendData } from '../../infrastructure/system/fake-backend/indexed-db-fake-backend-data';
import { ACCOUNT_DELETION_HOOKS } from './account.providers';
import { NOTIFICATIONS_PROVIDERS } from './notifications.providers';
import { SoldOutApi } from '../../application-core/orders/sold-out-api';
import type { ISubscription } from '../../application-core/system/subscription';
import { FakeNewsFeed } from '../../infrastructure/notifications/fake-news-feed';
import { FakeOrderFacts } from '../../infrastructure/notifications/fake-order-facts';
import { RATINGS_PROVIDERS } from './ratings.providers';
import { SUPPORT_PROVIDERS } from './support.providers';

const TEST = testFakeBackend();

/** A source of changes that never has any, for the modules these tests do not bind. */
const notWatched = (): ISubscription => ({ stop: (): void => undefined });

afterEach(async () => {
    await TEST.backend.close();
});

/** The Ratings, Support and Notifications bindings, with what they need from other modules. */
async function bound(): Promise<typeof TestBed> {
    const clock = new ManualClock();
    const scheduler = new ManualScheduler(clock);
    const random = new FixedRandomSource([0.5]);
    const orders = new StubOrdersApi();
    const deliveries = new StubDeliveryPartsApi(orders);
    const arrangements = new StubOrderArrangementsApi(orders);
    const tallies = new FakeRatingTallies(TEST.backend);
    const reviews = new FakeReviews(TEST.backend, clock, random);
    const sessions = new IndexedDbSessionStore(TEST.backend);
    const customers = new FakeSignedInCustomer(TEST.backend, sessions);
    TestBed.configureTestingModule({
        providers: [
            { provide: IndexedDbFakeBackendData, useValue: TEST.backend },
            { provide: Clock, useValue: clock },
            { provide: Scheduler, useValue: scheduler },
            { provide: RandomSource, useValue: random },
            { provide: OrdersApi, useValue: orders },
            { provide: DeliveryPartsApi, useValue: deliveries },
            { provide: OrderArrangementsApi, useValue: arrangements },
            { provide: FakeRatingTallies, useValue: tallies },
            { provide: FakeReviews, useValue: reviews },
            { provide: SessionStore, useValue: sessions },
            { provide: FakeSignedInCustomer, useValue: customers },
            ...RATINGS_PROVIDERS,
            ...SUPPORT_PROVIDERS,
            ...NOTIFICATIONS_PROVIDERS,
            { provide: SoldOutApi, useValue: { watchPrompts: notWatched } },
            { provide: FakeOrderFacts, useValue: {} },
            { provide: FakeNewsFeed, useValue: { watch: notWatched } },
        ],
    });
    const status = TestBed.inject(ApplicationInitStatus);
    await status.donePromise;
    return TestBed;
}

describe('the Ratings, Support and Notifications providers', () => {
    it('bind RatingsApi to the one Ratings fake', async () => {
        const injector = await bound();

        const api = injector.inject(RatingsApi);
        const fake = injector.inject(FakeRatingsApi);

        expect(api).toBe(fake);
    });

    it("add Ratings' hook and the Support fakes to Account's deletion hooks", async () => {
        const injector = await bound();

        const hooks = injector.inject(ACCOUNT_DELETION_HOOKS);
        const support = injector.inject(FakeSupportChatApi);
        const driverChat = injector.inject(FakeDriverChatApi);

        expect(hooks).toHaveLength(3);
        expect(hooks[1]).toBe(support);
        expect(hooks[2]).toBe(driverChat);
    });

    it("hand the Ratings fake a deleted customer's ID, never stopping the deletion", async () => {
        const injector = await bound();
        const ratings = injector.inject(FakeRatingsApi);
        const erase = vi.spyOn(ratings, 'eraseCustomer');
        const ratingsHook = injector.inject(ACCOUNT_DELETION_HOOKS)[0]!;

        const isStopped = await ratingsHook.hasActiveOrder(DEMO_CUSTOMER_ID);
        await ratingsHook.eraseCustomer(DEMO_CUSTOMER_ID);

        expect(isStopped).toBe(false);
        expect(erase).toHaveBeenCalledWith(DEMO_CUSTOMER_ID);
    });

    it('bind SupportChatApi to the one Support fake, which Demo also gets', async () => {
        const injector = await bound();

        const api = injector.inject(SupportChatApi);
        const fake = injector.inject(FakeSupportChatApi);

        expect(api).toBe(fake);
    });

    it('bind DriverChatApi to the one driver chat fake, which Demo also gets', async () => {
        const injector = await bound();

        const api = injector.inject(DriverChatApi);
        const fake = injector.inject(FakeDriverChatApi);

        expect(api).toBe(fake);
    });

    it("bind Notifications' ports to the fake push service and the device stores", async () => {
        const injector = await bound();

        const push = injector.inject(PushNotifications);
        const settings = injector.inject(NotificationSettingsStore);
        const list = injector.inject(NotificationListStore);
        const centre = injector.inject(NotificationCentre);
        const listed = centre.notifications();

        expect(push).toBeInstanceOf(FakePushNotifications);
        expect(settings).toBeInstanceOf(IndexedDbNotificationSettingsStore);
        expect(list).toBeInstanceOf(IndexedDbNotificationListStore);
        expect(listed.size).toBe(0);
    });
});
