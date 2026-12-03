import { Injector } from '@angular/core';
import { afterEach, describe, expect, it } from 'vitest';

import { AddressesApi } from '../../application-core/addresses/addresses-api';
import { AddressesFailure } from '../../application-core/addresses/addresses-failure';
import { CurrentAddressStore } from '../../application-core/addresses/current-address-store';
import { DeviceLocation } from '../../application-core/addresses/device-location';
import { AuthApi } from '../../application-core/account/auth-api';
import { SessionStore } from '../../application-core/account/session-store';
import { SmsInbox } from '../../application-core/account/sms-inbox';
import { MapProvider } from '../../application-core/maps/map-provider';
import { FixedRandomSource } from '../../application-core/system/randomness/fixed-random-source.testing';
import { RandomSource } from '../../application-core/system/randomness/random-source';
import { Clock } from '../../application-core/system/time/clock';
import { ManualClock } from '../../application-core/system/time/manual-clock.testing';
import { ManualScheduler } from '../../application-core/system/time/manual-scheduler.testing';
import { Scheduler } from '../../application-core/system/time/scheduler';
import { FakeAuthApi } from '../../infrastructure/account/fake-auth-api';
import { DEMO_CUSTOMER_ID } from '../../infrastructure/account/persisted-account';
import { FakeSmsInbox } from '../../infrastructure/account/fake-sms-inbox';
import { IndexedDbSessionStore } from '../../infrastructure/account/indexed-db-session-store';
import { FakeAddressesApi } from '../../infrastructure/addresses/fake-addresses-api';
import { FakeDeviceLocation } from '../../infrastructure/addresses/fake-device-location';
import { IndexedDbCurrentAddressStore } from '../../infrastructure/addresses/indexed-db-current-address-store';
import { SyntheticMapProvider } from '../../infrastructure/maps/synthetic-map-provider';
import { FakeOrdersApi } from '../../infrastructure/orders/fake-orders-api';
import { RidePlanner } from '../../infrastructure/orders/ride-planner';
import { testFakeBackend } from '../../infrastructure/system/fake-backend/fake-backend.testing';
import { IndexedDbFakeBackendData } from '../../infrastructure/system/fake-backend/indexed-db-fake-backend-data';
import { MapViewKind } from '../../ui/maps/map-view';
import { SyntheticMapView } from '../../ui/maps/synthetic-map-view';
import { ACCOUNT_DELETION_HOOKS, ACCOUNT_PROVIDERS } from './account.providers';
import { ADDRESSES_PROVIDERS } from './addresses.providers';
import { MAPS_PROVIDERS } from './maps.providers';
import { ORDERS_PROVIDERS } from './orders.providers';

const TEST = testFakeBackend();

afterEach(async () => {
    await TEST.backend.close();
});

function injector(): Injector {
    const clock = new ManualClock();
    const scheduler = new ManualScheduler(clock);
    const random = new FixedRandomSource([0.5]);
    return Injector.create({
        providers: [
            ...ACCOUNT_PROVIDERS,
            ...MAPS_PROVIDERS,
            ...ADDRESSES_PROVIDERS,
            ...ORDERS_PROVIDERS,
            { provide: IndexedDbFakeBackendData, useValue: TEST.backend },
            { provide: Clock, useValue: clock },
            { provide: Scheduler, useValue: scheduler },
            { provide: RandomSource, useValue: random },
            { provide: RidePlanner, useValue: {} },
        ],
    });
}

describe('the Account, Maps and Addresses providers', () => {
    it('bind the Account ports to their fakes, the SMS inbox and Demo sharing them', () => {
        const bound = injector();

        const inbox = bound.get(SmsInbox);
        const auth = bound.get(AuthApi);
        const sessions = bound.get(SessionStore);

        const fakeInbox = bound.get(FakeSmsInbox);
        const fakeAuth = bound.get(FakeAuthApi);
        expect(inbox).toBe(fakeInbox);
        expect(auth).toBe(fakeAuth);
        expect(sessions).toBeInstanceOf(IndexedDbSessionStore);
    });

    it('bind the map to the synthetic map, drawn by the synthetic map view', () => {
        const bound = injector();

        const maps = bound.get(MapProvider);
        const kind = bound.get(MapViewKind);

        expect(maps).toBeInstanceOf(SyntheticMapProvider);
        expect(kind.component).toBe(SyntheticMapView);
    });

    it('bind the Addresses ports to their fakes', () => {
        const bound = injector();

        const api = bound.get(AddressesApi);
        const store = bound.get(CurrentAddressStore);
        const location = bound.get(DeviceLocation);

        const fake = bound.get(FakeAddressesApi);
        expect(api).toBe(fake);
        expect(store).toBeInstanceOf(IndexedDbCurrentAddressStore);
        expect(location).toBeInstanceOf(FakeDeviceLocation);
    });

    it('answer for no one before sign-in', async () => {
        const bound = injector();
        const addresses = bound.get(AddressesApi);

        const result = await addresses.listAddresses();

        expect(result).toEqual({ isOk: false, code: AddressesFailure.SignInRequired });
    });

    it('hand deleting an account the Orders and Addresses hooks, addresses never stopping it', async () => {
        const bound = injector();

        const hooks = bound.get(ACCOUNT_DELETION_HOOKS);

        const [orders, addresses] = hooks;
        const isStopped = await addresses?.hasActiveOrder(DEMO_CUSTOMER_ID);
        expect(hooks).toHaveLength(2);
        const fakeOrders = bound.get(FakeOrdersApi);
        expect(orders).toBe(fakeOrders);
        expect(isStopped).toBe(false);
    });
});
