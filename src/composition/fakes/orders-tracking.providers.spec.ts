import { Injector } from '@angular/core';
import { afterEach, describe, expect, it } from 'vitest';

import { SessionStore } from '../../application-core/account/session-store';
import { MapProvider } from '../../application-core/maps/map-provider';
import { DeliveryPartsApi } from '../../application-core/orders/delivery-parts-api';
import { OrdersApi } from '../../application-core/orders/orders-api';
import { FixedRandomSource } from '../../application-core/system/randomness/fixed-random-source.testing';
import { RandomSource } from '../../application-core/system/randomness/random-source';
import { Clock } from '../../application-core/system/time/clock';
import { ManualClock } from '../../application-core/system/time/manual-clock.testing';
import { ManualScheduler } from '../../application-core/system/time/manual-scheduler.testing';
import { Scheduler } from '../../application-core/system/time/scheduler';
import { TrackingApi } from '../../application-core/tracking/tracking-api';
import { fail } from '../../domain/system/results/result';
import { MapFailure } from '../../application-core/maps/map-failure';
import { FakeDeliveryPartsApi } from '../../infrastructure/orders/fake-delivery-parts-api';
import { FakeOrdersApi } from '../../infrastructure/orders/fake-orders-api';
import { OrderGroups } from '../../infrastructure/orders/order-groups';
import { MemoryGroups } from '../../infrastructure/orders/order-groups.testing';
import { MemorySessionStore } from '../../infrastructure/orders/orders.testing';
import { RidePlanner } from '../../infrastructure/orders/ride-planner';
import { RoutePlanner } from '../../infrastructure/orders/route-planner';
import { testFakeBackend } from '../../infrastructure/system/fake-backend/fake-backend.testing';
import { IndexedDbFakeBackendData } from '../../infrastructure/system/fake-backend/indexed-db-fake-backend-data';
import { FakeTrackingApi } from '../../infrastructure/tracking/fake-tracking-api';
import { MapRidePlanner } from '../../infrastructure/tracking/map-ride-planner';
import { MapRoutePlanner } from '../../infrastructure/tracking/map-route-planner';
import { routeMaps } from '../../infrastructure/tracking/tracking.testing';
import { DELIVERY_PARTS_PROVIDERS } from './delivery-parts.providers';
import { ORDERS_PROVIDERS } from './orders.providers';
import { TRACKING_PROVIDERS } from './tracking.providers';

const TEST = testFakeBackend();

afterEach(async () => {
    await TEST.backend.close();
});

function injector(): Injector {
    const clock = new ManualClock();
    const scheduler = new ManualScheduler(clock);
    const random = new FixedRandomSource([0.5]);
    const maps = routeMaps(() => fail(MapFailure.NoRoute));
    return Injector.create({
        providers: [
            ...ORDERS_PROVIDERS,
            ...DELIVERY_PARTS_PROVIDERS,
            ...TRACKING_PROVIDERS,
            { provide: IndexedDbFakeBackendData, useValue: TEST.backend },
            { provide: Clock, useValue: clock },
            { provide: Scheduler, useValue: scheduler },
            { provide: RandomSource, useValue: random },
            { provide: SessionStore, useClass: MemorySessionStore },
            { provide: MapProvider, useValue: maps },
            { provide: OrderGroups, useClass: MemoryGroups },
        ],
    });
}

describe('the Orders and Tracking providers', () => {
    it('bind OrdersApi to the one Orders fake, which Demo also gets', () => {
        const bound = injector();

        const api = bound.get(OrdersApi);
        const fake = bound.get(FakeOrdersApi);

        expect(api).toBe(fake);
    });

    it('bind TrackingApi to the one Tracking fake, and plan rides on the map', () => {
        const bound = injector();

        const api = bound.get(TrackingApi);
        const fake = bound.get(FakeTrackingApi);
        const rides = bound.get(RidePlanner);

        expect(api).toBe(fake);
        expect(rides).toBeInstanceOf(MapRidePlanner);
    });

    it('bind DeliveryPartsApi to the one deliveries fake, which plans routes on the map', () => {
        const bound = injector();

        const api = bound.get(DeliveryPartsApi);
        const fake = bound.get(FakeDeliveryPartsApi);
        const routes = bound.get(RoutePlanner);

        expect(api).toBe(fake);
        expect(routes).toBeInstanceOf(MapRoutePlanner);
    });
});
