import type { Provider } from '@angular/core';

import { DeliveryPartsApi } from '../../application-core/orders/delivery-parts-api';
import { RandomSource } from '../../application-core/system/randomness/random-source';
import { Clock } from '../../application-core/system/time/clock';
import { FakeDeliveryPartsApi } from '../../infrastructure/orders/fake-delivery-parts-api';
import { FakeOrdersApi } from '../../infrastructure/orders/fake-orders-api';
import { OrderGroups } from '../../infrastructure/orders/order-groups';
import { RoutePlanner } from '../../infrastructure/orders/route-planner';
import { IndexedDbFakeBackendData } from '../../infrastructure/system/fake-backend/indexed-db-fake-backend-data';

/**
 * Binds Orders' port for deliveries from several restaurants to its fake
 * (docs/design/modules/orders.md). `FakeDeliveryPartsApi` is also provided as itself, for the
 * Tracking fake, which follows a delivery's route through its stops. Needs the Orders providers,
 * System's fake backend, Clock and RandomSource, the RoutePlanner the Tracking providers bind,
 * and the OrderGroups the Checkout providers bind, through which members follow a placed group
 * order (U233).
 */
export const DELIVERY_PARTS_PROVIDERS: readonly Provider[] = [
    {
        provide: FakeDeliveryPartsApi,
        useFactory: (
            orders: FakeOrdersApi,
            backend: IndexedDbFakeBackendData,
            clock: Clock,
            random: RandomSource,
            routes: RoutePlanner,
            groups: OrderGroups,
        ): FakeDeliveryPartsApi =>
            new FakeDeliveryPartsApi(orders, backend, clock, random, routes, groups),
        deps: [
            FakeOrdersApi,
            IndexedDbFakeBackendData,
            Clock,
            RandomSource,
            RoutePlanner,
            OrderGroups,
        ],
    },
    { provide: DeliveryPartsApi, useExisting: FakeDeliveryPartsApi },
];
