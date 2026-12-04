import type { EnvironmentProviders, Provider } from '@angular/core';
import { inject, provideAppInitializer } from '@angular/core';

import { SessionStore } from '../application-core/account/session-store';
import { SmsInbox } from '../application-core/account/sms-inbox';
import { CartStore } from '../application-core/cart/cart-store';
import { DemoControls } from '../application-core/demo/demo-controls';
import { FakeBackendData } from '../application-core/system/fake-backend/fake-backend-data';
import { RandomSource } from '../application-core/system/randomness/random-source';
import { Clock } from '../application-core/system/time/clock';
import { Scheduler } from '../application-core/system/time/scheduler';
import { DemoService } from '../application/demo/demo-service';
import { FakeCheckoutApi } from '../infrastructure/orders/fake-checkout-api';
import { FakeCardPaymentsApi } from '../infrastructure/payments/fake-card-payments-api';
import { FakeOfferFeed } from '../infrastructure/promotions/fake-offer-feed';
import { NotificationCentre } from '../application/notifications/notification-centre';
import { FakeAuthApi } from '../infrastructure/account/fake-auth-api';
import { AccountDemoHooks } from '../infrastructure/demo/account-demo-hooks';
import { DemoAccountHooks } from '../infrastructure/demo/demo-account-hooks';
import { DemoCartHooks } from '../infrastructure/demo/demo-cart-hooks';
import { DemoOrderHooks } from '../infrastructure/demo/demo-order-hooks';
import { DemoSupportHooks } from '../infrastructure/demo/demo-support-hooks';
import { DemoTrackingHooks } from '../infrastructure/demo/demo-tracking-hooks';
import { FakeDemoControls } from '../infrastructure/demo/fake-demo-controls';
import { OrdersDemoHooks } from '../infrastructure/demo/orders-demo-hooks';
import { SupportDemoHooks } from '../infrastructure/demo/support-demo-hooks';
import { TrackingDemoHooks } from '../infrastructure/demo/tracking-demo-hooks';
import { FakeOrdersApi } from '../infrastructure/orders/fake-orders-api';
import { FakeSupportChatApi } from '../infrastructure/support/fake-support-chat-api';
import { IndexedDbFakeBackendData } from '../infrastructure/system/fake-backend/indexed-db-fake-backend-data';
import { SeededRandomSource } from '../infrastructure/system/randomness/seeded-random-source';
import { BrowserDeviceTime } from '../infrastructure/system/time/browser-device-time';
import { DeviceTime } from '../infrastructure/system/time/device-time';
import { SimulatedClock } from '../infrastructure/system/time/simulated-clock';
import { SimulatedScheduler } from '../infrastructure/system/time/simulated-scheduler';
import { FakeTrackingApi } from '../infrastructure/tracking/fake-tracking-api';
import { ShellSlots } from '../ui/shell/shell-slots';
import { ACCOUNT_PROVIDERS } from './fakes/account.providers';
import { CartDemoHooks } from './fakes/cart-demo-hooks';
import { ADDRESSES_PROVIDERS } from './fakes/addresses.providers';
import { CART_PROVIDERS } from './fakes/cart.providers';
import { DELIVERY_PARTS_PROVIDERS } from './fakes/delivery-parts.providers';
import { DEMO_FEATURE_PROVIDERS } from './fakes/demo-features.providers';
import { CHECKOUT_PROVIDERS } from './fakes/checkout.providers';
import { CREDITS_PROVIDERS } from './fakes/credits.providers';
import { GIFT_CARDS_PROVIDERS } from './fakes/gift-cards.providers';
import { GROUP_ORDERS_PROVIDERS } from './fakes/group-orders.providers';
import { MEMBERSHIP_PROVIDERS } from './fakes/membership.providers';
import { PAYMENTS_PROVIDERS } from './fakes/payments.providers';
import { FAVOURITES_PROVIDERS } from './fakes/favourites.providers';
import { MAPS_PROVIDERS } from './fakes/maps.providers';
import { NOTIFICATIONS_PROVIDERS } from './fakes/notifications.providers';
import { ORDERS_PROVIDERS } from './fakes/orders.providers';
import { ORDER_ARRANGEMENTS_PROVIDERS } from './fakes/order-arrangements.providers';
import { PROBLEM_REPORTS_PROVIDERS } from './fakes/problem-reports.providers';
import { PROMOTIONS_PROVIDERS } from './fakes/promotions.providers';
import { RATINGS_PROVIDERS } from './fakes/ratings.providers';
import { RESTAURANTS_PROVIDERS } from './fakes/restaurants.providers';
import { SUPPORT_PROVIDERS } from './fakes/support.providers';
import { TRACKING_PROVIDERS } from './fakes/tracking.providers';

/**
 * System's fakes (docs/design/modules/system.md): the fake backend's storage engine, over the
 * browser's IndexedDB; the simulated clock and scheduler; and the seeded random source.
 */
const SYSTEM_PROVIDERS: readonly Provider[] = [
    { provide: DeviceTime, useClass: BrowserDeviceTime },
    {
        provide: IndexedDbFakeBackendData,
        useFactory: (deviceTime: DeviceTime): IndexedDbFakeBackendData =>
            new IndexedDbFakeBackendData(indexedDB, deviceTime),
        deps: [DeviceTime],
    },
    { provide: FakeBackendData, useExisting: IndexedDbFakeBackendData },
    {
        provide: SimulatedClock,
        useFactory: (deviceTime: DeviceTime, backend: IndexedDbFakeBackendData): SimulatedClock =>
            new SimulatedClock(deviceTime, backend),
        deps: [DeviceTime, IndexedDbFakeBackendData],
    },
    { provide: Clock, useExisting: SimulatedClock },
    {
        provide: SimulatedScheduler,
        useFactory: (clock: SimulatedClock, deviceTime: DeviceTime): SimulatedScheduler =>
            new SimulatedScheduler(clock, deviceTime),
        deps: [SimulatedClock, DeviceTime],
    },
    { provide: Scheduler, useExisting: SimulatedScheduler },
    {
        provide: RandomSource,
        useFactory: (deviceTime: DeviceTime): RandomSource => {
            const seed = deviceTime.now().epochMilliseconds;
            return new SeededRandomSource(seed);
        },
        deps: [DeviceTime],
    },
];

/**
 * Demo's controls (docs/design/modules/demo.md), bound only here, with the fakes, so a build
 * against the real backend has none. Each module's demo hooks call its fake; the cart's call the
 * CartStore, bound here because Demo may not use Cart.
 */
const DEMO_PROVIDERS: readonly Provider[] = [
    {
        provide: DemoOrderHooks,
        useFactory: (
            orders: FakeOrdersApi,
            backend: IndexedDbFakeBackendData,
            random: RandomSource,
        ): DemoOrderHooks => new OrdersDemoHooks(orders, backend, random),
        deps: [FakeOrdersApi, IndexedDbFakeBackendData, RandomSource],
    },
    {
        provide: DemoTrackingHooks,
        useFactory: (tracking: FakeTrackingApi): DemoTrackingHooks =>
            new TrackingDemoHooks(tracking),
        deps: [FakeTrackingApi],
    },
    {
        provide: DemoSupportHooks,
        useFactory: (support: FakeSupportChatApi): DemoSupportHooks =>
            new SupportDemoHooks(support),
        deps: [FakeSupportChatApi],
    },
    {
        provide: DemoAccountHooks,
        useFactory: (
            smsInbox: SmsInbox,
            auth: FakeAuthApi,
            sessions: SessionStore,
        ): DemoAccountHooks => new AccountDemoHooks(smsInbox, auth, sessions),
        deps: [SmsInbox, FakeAuthApi, SessionStore],
    },
    {
        provide: DemoCartHooks,
        useFactory: (store: CartStore): DemoCartHooks => new CartDemoHooks(store),
        deps: [CartStore],
    },
    {
        provide: DemoControls,
        useFactory: (
            backend: IndexedDbFakeBackendData,
            clock: SimulatedClock,
            orders: DemoOrderHooks,
            tracking: DemoTrackingHooks,
            support: DemoSupportHooks,
            account: DemoAccountHooks,
            cart: DemoCartHooks,
        ): DemoControls =>
            new FakeDemoControls({ backend, clock, orders, tracking, support, account, cart }),
        deps: [
            IndexedDbFakeBackendData,
            SimulatedClock,
            DemoOrderHooks,
            DemoTrackingHooks,
            DemoSupportHooks,
            DemoAccountHooks,
            DemoCartHooks,
        ],
    },
    {
        provide: DemoService,
        useFactory: (controls: DemoControls): DemoService => new DemoService(controls),
        deps: [DemoControls],
    },
];

/**
 * As the app starts, in order: reads the simulated clock's stored anchor first, so the time goes
 * on from where it was; shows the shell's Demo badge with the clock's speed, kept up to date; then
 * marks the card refunds whose 5 days are over as arrived and has the Scheduler wake the Payments
 * fake at the next (U216); then settles the money of orders that changed while the app was
 * closed (refunds, cashback) and has the Scheduler wake the Checkout fake at each order's next
 * step; then feeds the restaurants' offer summaries from the promotions running, kept in step;
 * then starts the notification centre, which loads the list kept on the device and starts
 * receiving, so changes made while the app was closed are listed without banners.
 */
async function startFakeBackend(): Promise<void> {
    const clock = inject(SimulatedClock);
    const slots = inject(ShellSlots);
    const centre = inject(NotificationCentre);
    const payments = inject(FakeCardPaymentsApi);
    const checkout = inject(FakeCheckoutApi);
    const offers = inject(FakeOfferFeed);
    const showSpeed = (): void => {
        slots.demo.set({ clockSpeed: clock.speed });
    };
    await clock.load();
    showSpeed();
    clock.onChange(showSpeed);
    await payments.start();
    await checkout.start();
    await offers.start();
    await centre.start();
}

/**
 * Binds each port to its fake: the group of bindings used until the backend integration
 * initiative adds an HTTP group (docs/design/architecture/layers.md#composition-root). System's
 * and Demo's bindings are here; each other module's are in `fakes/<module>.providers.ts`. The
 * one app initializer starts the fakes in order, the clock first.
 */
export const FAKE_BACKEND_PROVIDERS: readonly (Provider | EnvironmentProviders)[] = [
    ...SYSTEM_PROVIDERS,
    ...ACCOUNT_PROVIDERS,
    ...MAPS_PROVIDERS,
    ...ADDRESSES_PROVIDERS,
    ...RESTAURANTS_PROVIDERS,
    ...CART_PROVIDERS,
    ...PAYMENTS_PROVIDERS,
    ...MEMBERSHIP_PROVIDERS,
    ...CREDITS_PROVIDERS,
    ...GIFT_CARDS_PROVIDERS,
    ...PROMOTIONS_PROVIDERS,
    ...ORDERS_PROVIDERS,
    ...ORDER_ARRANGEMENTS_PROVIDERS,
    ...DELIVERY_PARTS_PROVIDERS,
    ...CHECKOUT_PROVIDERS,
    ...TRACKING_PROVIDERS,
    ...RATINGS_PROVIDERS,
    ...GROUP_ORDERS_PROVIDERS,
    ...PROBLEM_REPORTS_PROVIDERS,
    ...SUPPORT_PROVIDERS,
    ...FAVOURITES_PROVIDERS,
    ...NOTIFICATIONS_PROVIDERS,
    ...DEMO_PROVIDERS,
    ...DEMO_FEATURE_PROVIDERS,
    provideAppInitializer(startFakeBackend),
];
