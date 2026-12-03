import type { Provider } from '@angular/core';
import { InjectionToken } from '@angular/core';

import { AuthApi } from '../../application-core/account/auth-api';
import { ProfileApi } from '../../application-core/account/profile-api';
import { SessionStore } from '../../application-core/account/session-store';
import { SmsInbox } from '../../application-core/account/sms-inbox';
import { RandomSource } from '../../application-core/system/randomness/random-source';
import { Clock } from '../../application-core/system/time/clock';
import type { IAccountDeletionHook } from '../../infrastructure/account/account-deletion-hook';
import { FakeAuthApi } from '../../infrastructure/account/fake-auth-api';
import { FakeProfileApi } from '../../infrastructure/account/fake-profile-api';
import { FakeSmsInbox } from '../../infrastructure/account/fake-sms-inbox';
import { IndexedDbSessionStore } from '../../infrastructure/account/indexed-db-session-store';
import { FakeSignedInCustomer } from '../../infrastructure/account/signed-in-customer';
import { FakeOrdersApi } from '../../infrastructure/orders/fake-orders-api';
import { IndexedDbFakeBackendData } from '../../infrastructure/system/fake-backend/indexed-db-fake-backend-data';

/**
 * The other modules' fakes that deleting an account asks (REQ-PROF-7): whether the customer has
 * an order in progress, then to remove the customer's data. Each module's providers add one, with
 * `multi: true`.
 */
export const ACCOUNT_DELETION_HOOKS = new InjectionToken<readonly IAccountDeletionHook[]>(
    'ACCOUNT_DELETION_HOOKS',
);

/**
 * Binds Account's ports to its fakes (docs/design/modules/account.md). The session is device
 * data, in the device database of System's storage engine. `FakeSmsInbox` is the `SmsInbox` the
 * UI watches to show each code in the "Demo SMS · simulated" banner; `FakeAuthApi` is also
 * provided as itself, for Demo's "end the session"; `FakeSignedInCustomer` tells fakes of modules
 * that cannot use Account who is calling. Orders' deletion hook is added here. Needs System's fake
 * backend, Clock and RandomSource, and the Orders providers.
 */
export const ACCOUNT_PROVIDERS: readonly Provider[] = [
    { provide: FakeSmsInbox, useFactory: (): FakeSmsInbox => new FakeSmsInbox() },
    { provide: SmsInbox, useExisting: FakeSmsInbox },
    {
        provide: SessionStore,
        useFactory: (backend: IndexedDbFakeBackendData): SessionStore =>
            new IndexedDbSessionStore(backend),
        deps: [IndexedDbFakeBackendData],
    },
    {
        provide: FakeAuthApi,
        useFactory: (
            backend: IndexedDbFakeBackendData,
            clock: Clock,
            random: RandomSource,
            inbox: FakeSmsInbox,
            sessions: SessionStore,
        ): FakeAuthApi => new FakeAuthApi(backend, clock, random, inbox, sessions),
        deps: [IndexedDbFakeBackendData, Clock, RandomSource, FakeSmsInbox, SessionStore],
    },
    { provide: AuthApi, useExisting: FakeAuthApi },
    {
        provide: ProfileApi,
        useFactory: (
            backend: IndexedDbFakeBackendData,
            sessions: SessionStore,
            hooks: readonly IAccountDeletionHook[],
        ): ProfileApi => new FakeProfileApi(backend, sessions, hooks),
        deps: [IndexedDbFakeBackendData, SessionStore, ACCOUNT_DELETION_HOOKS],
    },
    {
        provide: FakeSignedInCustomer,
        useFactory: (
            backend: IndexedDbFakeBackendData,
            sessions: SessionStore,
        ): FakeSignedInCustomer => new FakeSignedInCustomer(backend, sessions),
        deps: [IndexedDbFakeBackendData, SessionStore],
    },
    {
        provide: ACCOUNT_DELETION_HOOKS,
        useFactory: (orders: FakeOrdersApi): IAccountDeletionHook => orders,
        deps: [FakeOrdersApi],
        multi: true,
    },
];
