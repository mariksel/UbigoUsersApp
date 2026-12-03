import type { Provider } from '@angular/core';

import { SessionStore } from '../../application-core/account/session-store';
import { OrdersApi } from '../../application-core/orders/orders-api';
import { RandomSource } from '../../application-core/system/randomness/random-source';
import { Clock } from '../../application-core/system/time/clock';
import { Scheduler } from '../../application-core/system/time/scheduler';
import { FakeOrdersApi } from '../../infrastructure/orders/fake-orders-api';
import { RidePlanner } from '../../infrastructure/orders/ride-planner';
import { IndexedDbFakeBackendData } from '../../infrastructure/system/fake-backend/indexed-db-fake-backend-data';

/**
 * Binds Orders' port to its fake (docs/design/modules/orders.md). `FakeOrdersApi` is also
 * provided as itself, for Demo's controls (advance an order, cancel as support, decline the next
 * order), the Tracking fake, and Account's deletion hook. Needs System's fake backend, Clock,
 * Scheduler and RandomSource, Account's SessionStore, and the RidePlanner the Tracking providers
 * bind.
 */
export const ORDERS_PROVIDERS: readonly Provider[] = [
    {
        provide: FakeOrdersApi,
        useFactory: (
            backend: IndexedDbFakeBackendData,
            clock: Clock,
            scheduler: Scheduler,
            random: RandomSource,
            sessions: SessionStore,
            rides: RidePlanner,
        ): FakeOrdersApi => new FakeOrdersApi(backend, clock, scheduler, random, sessions, rides),
        deps: [
            IndexedDbFakeBackendData,
            Clock,
            Scheduler,
            RandomSource,
            SessionStore,
            RidePlanner,
        ],
    },
    { provide: OrdersApi, useExisting: FakeOrdersApi },
];
