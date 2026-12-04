import type { Provider } from '@angular/core';
import { Injector } from '@angular/core';

import { SessionStore } from '../../application-core/account/session-store';
import { OrdersApi } from '../../application-core/orders/orders-api';
import { DriverChatApi } from '../../application-core/support/driver-chat-api';
import { SupportChatApi } from '../../application-core/support/support-chat-api';
import { RandomSource } from '../../application-core/system/randomness/random-source';
import { Clock } from '../../application-core/system/time/clock';
import { Scheduler } from '../../application-core/system/time/scheduler';
import type { IAccountDeletionHook } from '../../infrastructure/account/account-deletion-hook';
import { FakeSignedInCustomer } from '../../infrastructure/account/signed-in-customer';
import { FakeDeliveryPartsApi } from '../../infrastructure/orders/fake-delivery-parts-api';
import { OrdersDriverAssignments } from '../../infrastructure/support/driver-assignments';
import { FakeDriverChatApi } from '../../infrastructure/support/fake-driver-chat-api';
import { FakeSupportChatApi } from '../../infrastructure/support/fake-support-chat-api';
import { IndexedDbFakeBackendData } from '../../infrastructure/system/fake-backend/indexed-db-fake-backend-data';
import { ACCOUNT_DELETION_HOOKS } from './account.providers';

/**
 * Binds Support's ports to their fakes (docs/design/modules/support.md). `FakeSupportChatApi` is
 * also provided as itself, for Demo's "send the support reply now", and `FakeDriverChatApi` for
 * the hook that makes the driver write; both are added to Account's deletion hooks, so deleting
 * an account removes its conversations. Needs System's fake backend, Clock, Scheduler and
 * RandomSource, Account's `SessionStore` and `FakeSignedInCustomer`, and Orders' `OrdersApi`; and,
 * once a driver chat is used, `FakeDeliveryPartsApi`, whose delivery plans say when a driver is
 * assigned, which opens the chat with them, picks up and arrives, which the fake driver's script
 * follows (FND-100, U206).
 */
export const SUPPORT_PROVIDERS: readonly Provider[] = [
    {
        provide: FakeSupportChatApi,
        useFactory: (
            backend: IndexedDbFakeBackendData,
            sessions: SessionStore,
            orders: OrdersApi,
            clock: Clock,
            scheduler: Scheduler,
            random: RandomSource,
        ): FakeSupportChatApi =>
            new FakeSupportChatApi(backend, sessions, orders, clock, scheduler, random),
        deps: [IndexedDbFakeBackendData, SessionStore, OrdersApi, Clock, Scheduler, RandomSource],
    },
    { provide: SupportChatApi, useExisting: FakeSupportChatApi },
    {
        provide: ACCOUNT_DELETION_HOOKS,
        useFactory: (support: FakeSupportChatApi): IAccountDeletionHook => support,
        deps: [FakeSupportChatApi],
        multi: true,
    },
    {
        provide: FakeDriverChatApi,
        useFactory: (
            backend: IndexedDbFakeBackendData,
            customers: FakeSignedInCustomer,
            orders: OrdersApi,
            injector: Injector,
            clock: Clock,
            scheduler: Scheduler,
            random: RandomSource,
        ): FakeDriverChatApi => {
            const deliveries: Pick<FakeDeliveryPartsApi, 'deliveryOf'> = {
                deliveryOf: (order) => injector.get(FakeDeliveryPartsApi).deliveryOf(order),
            };
            const assignments = new OrdersDriverAssignments(backend, deliveries);
            return new FakeDriverChatApi(
                backend,
                customers,
                orders,
                assignments,
                clock,
                scheduler,
                random,
            );
        },
        deps: [
            IndexedDbFakeBackendData,
            FakeSignedInCustomer,
            OrdersApi,
            Injector,
            Clock,
            Scheduler,
            RandomSource,
        ],
    },
    { provide: DriverChatApi, useExisting: FakeDriverChatApi },
    {
        provide: ACCOUNT_DELETION_HOOKS,
        useFactory: (driverChat: FakeDriverChatApi): IAccountDeletionHook => driverChat,
        deps: [FakeDriverChatApi],
        multi: true,
    },
];
