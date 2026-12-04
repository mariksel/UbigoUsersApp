import type { Provider } from '@angular/core';

import { OrderArrangementsApi } from '../../application-core/orders/order-arrangements-api';
import { SoldOutApi } from '../../application-core/orders/sold-out-api';
import { RandomSource } from '../../application-core/system/randomness/random-source';
import { Clock } from '../../application-core/system/time/clock';
import { Scheduler } from '../../application-core/system/time/scheduler';
import { FakeSignedInCustomer } from '../../infrastructure/account/signed-in-customer';
import { FakeDeliveryPartsApi } from '../../infrastructure/orders/fake-delivery-parts-api';
import { FakeOrderArrangementsApi } from '../../infrastructure/orders/fake-order-arrangements-api';
import { FakeOrdersApi } from '../../infrastructure/orders/fake-orders-api';
import { FakeSoldOutApi } from '../../infrastructure/orders/fake-sold-out-api';
import { IndexedDbFakeBackendData } from '../../infrastructure/system/fake-backend/indexed-db-fake-backend-data';

/**
 * Binds Orders' arrangements and sold-out ports to their fakes (docs/design/modules/orders.md).
 * Each fake is also provided as itself, for Demo's controls: marking a pickup order collected,
 * making an ID check fail, and finding an item sold out. Needs System's fake backend, Clock,
 * Scheduler and RandomSource, the Orders fake, the Delivery Parts fake, through which a combined
 * delivery's part emptied by sold-out items is cancelled on its own, and Account's
 * `FakeSignedInCustomer`, whose delivery history gives the leave-at-the-door default.
 */
export const ORDER_ARRANGEMENTS_PROVIDERS: readonly Provider[] = [
    {
        provide: FakeOrderArrangementsApi,
        useFactory: (
            backend: IndexedDbFakeBackendData,
            clock: Clock,
            orders: FakeOrdersApi,
            customers: FakeSignedInCustomer,
        ): FakeOrderArrangementsApi =>
            new FakeOrderArrangementsApi(backend, clock, orders, customers),
        deps: [IndexedDbFakeBackendData, Clock, FakeOrdersApi, FakeSignedInCustomer],
    },
    { provide: OrderArrangementsApi, useExisting: FakeOrderArrangementsApi },
    {
        provide: FakeSoldOutApi,
        useFactory: (
            backend: IndexedDbFakeBackendData,
            clock: Clock,
            scheduler: Scheduler,
            random: RandomSource,
            orders: FakeOrdersApi,
            parts: FakeDeliveryPartsApi,
        ): FakeSoldOutApi => new FakeSoldOutApi(backend, clock, scheduler, random, orders, parts),
        deps: [
            IndexedDbFakeBackendData,
            Clock,
            Scheduler,
            RandomSource,
            FakeOrdersApi,
            FakeDeliveryPartsApi,
        ],
    },
    { provide: SoldOutApi, useExisting: FakeSoldOutApi },
];
