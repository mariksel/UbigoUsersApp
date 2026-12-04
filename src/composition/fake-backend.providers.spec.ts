import type { ProviderToken } from '@angular/core';
import { ApplicationInitStatus } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { FakeCardPaymentsApi } from '../infrastructure/payments/fake-card-payments-api';
import { FakeMembershipApi } from '../infrastructure/membership/fake-membership-api';
import { FakeCreditsApi } from '../infrastructure/credits/fake-credits-api';
import { AddressesApi } from '../application-core/addresses/addresses-api';
import { CurrentAddressStore } from '../application-core/addresses/current-address-store';
import { DeviceLocation } from '../application-core/addresses/device-location';
import { AuthApi } from '../application-core/account/auth-api';
import { ProfileApi } from '../application-core/account/profile-api';
import { SessionStore } from '../application-core/account/session-store';
import { SmsInbox } from '../application-core/account/sms-inbox';
import { CartStore } from '../application-core/cart/cart-store';
import { DemoControls } from '../application-core/demo/demo-controls';
import { GroupOrdersApi } from '../application-core/group-orders/group-orders-api';
import { MapProvider } from '../application-core/maps/map-provider';
import { NotificationListStore } from '../application-core/notifications/notification-list-store';
import { NotificationSettingsStore } from '../application-core/notifications/notification-settings-store';
import { PushNotifications } from '../application-core/notifications/push-notifications';
import { OrdersApi } from '../application-core/orders/orders-api';
import { ProblemReportsApi } from '../application-core/problem-reports/problem-reports-api';
import { RatingsApi } from '../application-core/ratings/ratings-api';
import { RestaurantsApi } from '../application-core/restaurants/restaurants-api';
import { DriverChatApi } from '../application-core/support/driver-chat-api';
import { SupportChatApi } from '../application-core/support/support-chat-api';
import { FakeBackendData } from '../application-core/system/fake-backend/fake-backend-data';
import { RandomSource } from '../application-core/system/randomness/random-source';
import { Clock } from '../application-core/system/time/clock';
import { Scheduler } from '../application-core/system/time/scheduler';
import { TrackingApi } from '../application-core/tracking/tracking-api';
import { DemoService } from '../application/demo/demo-service';
import { NotificationCentre } from '../application/notifications/notification-centre';
import { SignInCode } from '../domain/account/sign-in-code';
import { PhoneNumber } from '../domain/system/albania/phone-number';
import { dummyInternational, DummyMobile } from '../domain/system/albania/dummy-phone-numbers';
import { FakeAuthApi } from '../infrastructure/account/fake-auth-api';
import { DEMO_CUSTOMER_ID } from '../infrastructure/account/persisted-account';
import { FakeSignedInCustomer } from '../infrastructure/account/signed-in-customer';
import { FakeGroupOrdersApi } from '../infrastructure/group-orders/fake-group-orders-api';
import { FakeOrdersApi } from '../infrastructure/orders/fake-orders-api';
import { FakeProblemReportsApi } from '../infrastructure/problem-reports/fake-problem-reports-api';
import { FakeRatingsApi } from '../infrastructure/ratings/fake-ratings-api';
import { FakeDriverChatApi } from '../infrastructure/support/fake-driver-chat-api';
import { FakeSupportChatApi } from '../infrastructure/support/fake-support-chat-api';
import { testFakeBackend } from '../infrastructure/system/fake-backend/fake-backend.testing';
import { IndexedDbFakeBackendData } from '../infrastructure/system/fake-backend/indexed-db-fake-backend-data';
import { SeededRandomSource } from '../infrastructure/system/randomness/seeded-random-source';
import { SimulatedClock } from '../infrastructure/system/time/simulated-clock';
import { SimulatedScheduler } from '../infrastructure/system/time/simulated-scheduler';
import { MapViewKind } from '../ui/maps/map-view';
import { ShellSlots } from '../ui/shell/shell-slots';
import { ACCOUNT_DELETION_HOOKS } from './fakes/account.providers';
import { FAKE_BACKEND_PROVIDERS } from './fake-backend.providers';

const DEMO_PHONE = PhoneNumber.create({
    international: dummyInternational(DummyMobile.DemoCustomer),
});

let opened: IndexedDbFakeBackendData | undefined;

afterEach(async () => {
    await opened?.close();
    opened = undefined;
});

/** A test injector with the fake backend's bindings, over fresh storage. */
function configure(): void {
    const test = testFakeBackend();
    opened = test.backend;
    TestBed.configureTestingModule({
        providers: [
            ...FAKE_BACKEND_PROVIDERS,
            { provide: IndexedDbFakeBackendData, useValue: test.backend },
        ],
    });
}

/** The bindings, once the app initializer has run. */
async function started(): Promise<typeof TestBed> {
    configure();
    await TestBed.inject(ApplicationInitStatus).donePromise;
    return TestBed;
}

describe("the fake backend's bindings", () => {
    it.each([
        ['Clock', Clock, SimulatedClock],
        ['Scheduler', Scheduler, SimulatedScheduler],
        ['FakeBackendData', FakeBackendData, IndexedDbFakeBackendData],
        ['RandomSource', RandomSource, SeededRandomSource],
    ] as const)("bind System's %s to its fake", (_port, port, fake) => {
        configure();

        const bound = TestBed.inject(port as ProviderToken<unknown>);

        expect(bound).toBeInstanceOf(fake);
    });

    it('bind the Clock and the fake backend each to one instance', () => {
        configure();

        const clock = TestBed.inject(Clock);
        const simulated = TestBed.inject(SimulatedClock);
        const data = TestBed.inject(FakeBackendData);
        const backend = TestBed.inject(IndexedDbFakeBackendData);

        expect(clock).toBe(simulated);
        expect(data).toBe(backend);
    });

    it.each([
        ['AuthApi', AuthApi],
        ['ProfileApi', ProfileApi],
        ['SessionStore', SessionStore],
        ['SmsInbox', SmsInbox],
        ['AddressesApi', AddressesApi],
        ['CurrentAddressStore', CurrentAddressStore],
        ['DeviceLocation', DeviceLocation],
        ['MapProvider', MapProvider],
        ['MapViewKind', MapViewKind],
        ['RestaurantsApi', RestaurantsApi],
        ['CartStore', CartStore],
        ['OrdersApi', OrdersApi],
        ['TrackingApi', TrackingApi],
        ['RatingsApi', RatingsApi],
        ['SupportChatApi', SupportChatApi],
        ['DriverChatApi', DriverChatApi],
        ['GroupOrdersApi', GroupOrdersApi],
        ['ProblemReportsApi', ProblemReportsApi],
        ['PushNotifications', PushNotifications],
        ['NotificationSettingsStore', NotificationSettingsStore],
        ['NotificationListStore', NotificationListStore],
        ['NotificationCentre', NotificationCentre],
        ['DemoControls', DemoControls],
        ['DemoService', DemoService],
    ] as const)('bind %s', (_name, token) => {
        configure();

        const bound = TestBed.inject(token as ProviderToken<unknown>);

        expect(bound).toBeDefined();
    });

    it("give Demo the same Account and Support fakes the app's ports use", () => {
        configure();

        const auth = TestBed.inject(AuthApi);
        const support = TestBed.inject(SupportChatApi);

        const fakeAuth = TestBed.inject(FakeAuthApi);
        const fakeSupport = TestBed.inject(FakeSupportChatApi);
        expect(auth).toBe(fakeAuth);
        expect(support).toBe(fakeSupport);
    });
});

describe('starting the fake backend', () => {
    it("shows the clock's speed on the Demo badge", async () => {
        const injector = await started();

        const badge = injector.inject(ShellSlots).demo();

        expect(badge).toEqual({ clockSpeed: 1 });
    });

    it('loads the clock before it starts the notification centre', async () => {
        const load = vi.spyOn(SimulatedClock.prototype, 'load');
        const start = vi.spyOn(NotificationCentre.prototype, 'start');

        await started();

        const [loadOrder] = load.mock.invocationCallOrder;
        const [startOrder] = start.mock.invocationCallOrder;
        expect(load).toHaveBeenCalledOnce();
        expect(start).toHaveBeenCalledOnce();
        expect(loadOrder).toBeLessThan(startOrder!);
        load.mockRestore();
        start.mockRestore();
    });
});

describe("deleting an account, through the composition root's hooks", () => {
    it('asks Orders first, and the Support, Group Orders and Problem Reports fakes', async () => {
        const injector = await started();

        const hooks = injector.inject(ACCOUNT_DELETION_HOOKS);

        const orders = injector.inject(FakeOrdersApi);
        const support = injector.inject(FakeSupportChatApi);
        const driverChat = injector.inject(FakeDriverChatApi);
        const groupOrders = injector.inject(FakeGroupOrdersApi);
        const problemReports = injector.inject(FakeProblemReportsApi);
        expect(hooks[0]).toBe(orders);
        expect(hooks).toContain(support);
        expect(hooks).toContain(driverChat);
        expect(hooks).toContain(groupOrders);
        expect(hooks).toContain(problemReports);
    });

    it('is never stopped by addresses, ratings or support', async () => {
        const injector = await started();
        const [, ...others] = injector.inject(ACCOUNT_DELETION_HOOKS);
        const asked = others.map((hook) => hook.hasActiveOrder(DEMO_CUSTOMER_ID));

        const answers = await Promise.all(asked);

        expect(answers).not.toContain(true);
    });

    it("removes the customer's ratings through the Ratings fake", async () => {
        const injector = await started();
        const ratings = injector.inject(FakeRatingsApi);
        const erase = vi.spyOn(ratings, 'eraseCustomer');
        const hooks = injector.inject(ACCOUNT_DELETION_HOOKS);

        const erasing = hooks.map((hook) => hook.eraseCustomer(DEMO_CUSTOMER_ID));
        await Promise.all(erasing);

        expect(erase).toHaveBeenCalledWith(DEMO_CUSTOMER_ID);
    });

    it('removes the credits, the membership and the saved cards too (U191)', async () => {
        const injector = await started();
        const hooks = injector.inject(ACCOUNT_DELETION_HOOKS);

        const fakes = [FakeCreditsApi, FakeMembershipApi, FakeCardPaymentsApi].map((token) =>
            injector.inject<unknown>(token),
        );

        const included = fakes.map((fake) => hooks.some((hook) => hook === fake));
        expect(included).toEqual([true, true, true]);
    });
});

describe('the signed-in caller', () => {
    /** Signs the demo customer in with the code the fake SMS brought, and keeps the session. */
    async function signIn(injector: typeof TestBed): Promise<void> {
        const auth = injector.inject(AuthApi);
        const inbox = injector.inject(SmsInbox);
        await auth.requestCode(DEMO_PHONE);
        const code = inbox.lastMessage()?.code ?? SignInCode.create({ digits: '000000' });
        const result = await auth.verifyCode(DEMO_PHONE, code);
        if (!result.isOk) {
            throw new Error(`Expected to sign in, not ${result.code}.`);
        }
        await injector.inject(SessionStore).saveSession(result.value.session);
    }

    it('is no one before sign-in', async () => {
        const injector = await started();

        const customerId = await injector.inject(FakeSignedInCustomer).customerId();

        expect(customerId).toBeUndefined();
    });

    it('is the customer whose session the device keeps, for the Addresses fake too', async () => {
        const injector = await started();
        await signIn(injector);

        const customerId = await injector.inject(FakeSignedInCustomer).customerId();
        const addresses = await injector.inject(AddressesApi).listAddresses();

        expect(customerId).toBe(DEMO_CUSTOMER_ID);
        expect(addresses.isOk).toBe(true);
    });
});
