import type { Provider } from '@angular/core';

import { GroupOrdersApi } from '../../application-core/group-orders/group-orders-api';
import { RestaurantsApi } from '../../application-core/restaurants/restaurants-api';
import { RandomSource } from '../../application-core/system/randomness/random-source';
import { Clock } from '../../application-core/system/time/clock';
import type { IAccountDeletionHook } from '../../infrastructure/account/account-deletion-hook';
import { FakeSignedInCustomer } from '../../infrastructure/account/signed-in-customer';
import { FakeGroupOrdersApi } from '../../infrastructure/group-orders/fake-group-orders-api';
import { IndexedDbFakeBackendData } from '../../infrastructure/system/fake-backend/indexed-db-fake-backend-data';
import { ACCOUNT_DELETION_HOOKS } from './account.providers';

/**
 * Binds Group Orders' port to its fake (docs/design/modules/group-orders.md).
 * `FakeGroupOrdersApi` is also provided as itself, for the Demo hooks that simulate friends
 * joining and adding, and added to Account's deletion hooks, so deleting an account removes the
 * customer from group orders. Needs System's fake backend, Clock and RandomSource, Account's
 * `FakeSignedInCustomer`, and Restaurants' `RestaurantsApi`.
 */
export const GROUP_ORDERS_PROVIDERS: readonly Provider[] = [
    {
        provide: FakeGroupOrdersApi,
        useFactory: (
            backend: IndexedDbFakeBackendData,
            customers: FakeSignedInCustomer,
            restaurants: RestaurantsApi,
            clock: Clock,
            random: RandomSource,
        ): FakeGroupOrdersApi =>
            new FakeGroupOrdersApi(backend, customers, restaurants, clock, random),
        deps: [
            IndexedDbFakeBackendData,
            FakeSignedInCustomer,
            RestaurantsApi,
            Clock,
            RandomSource,
        ],
    },
    { provide: GroupOrdersApi, useExisting: FakeGroupOrdersApi },
    {
        provide: ACCOUNT_DELETION_HOOKS,
        useFactory: (groupOrders: FakeGroupOrdersApi): IAccountDeletionHook => groupOrders,
        deps: [FakeGroupOrdersApi],
        multi: true,
    },
];
