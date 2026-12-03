import type { Provider } from '@angular/core';

import { SessionStore } from '../../application-core/account/session-store';
import { OrdersApi } from '../../application-core/orders/orders-api';
import { SupportChatApi } from '../../application-core/support/support-chat-api';
import { RandomSource } from '../../application-core/system/randomness/random-source';
import { Clock } from '../../application-core/system/time/clock';
import { Scheduler } from '../../application-core/system/time/scheduler';
import type { IAccountDeletionHook } from '../../infrastructure/account/account-deletion-hook';
import { FakeSupportChatApi } from '../../infrastructure/support/fake-support-chat-api';
import { IndexedDbFakeBackendData } from '../../infrastructure/system/fake-backend/indexed-db-fake-backend-data';
import { ACCOUNT_DELETION_HOOKS } from './account.providers';

/**
 * Binds Support's port to its fake (docs/design/modules/support.md). `FakeSupportChatApi` is also
 * provided as itself, for Demo's "send the support reply now", and added to Account's deletion
 * hooks, so deleting an account removes its conversations. Needs
 * System's fake backend, Clock, Scheduler and RandomSource, Account's `SessionStore`, and Orders'
 * `OrdersApi`.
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
];
