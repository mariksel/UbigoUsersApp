import type { Provider } from '@angular/core';

import type { IAccountDeletionHook } from '../../infrastructure/account/account-deletion-hook';
import { ACCOUNT_DELETION_HOOKS } from './account.providers';
import { CardPaymentsApi } from '../../application-core/payments/card-payments-api';
import { RandomSource } from '../../application-core/system/randomness/random-source';
import { Clock } from '../../application-core/system/time/clock';
import { Scheduler } from '../../application-core/system/time/scheduler';
import { FakeSignedInCustomer } from '../../infrastructure/account/signed-in-customer';
import { FakeCardPaymentsApi } from '../../infrastructure/payments/fake-card-payments-api';
import { IndexedDbFakeBackendData } from '../../infrastructure/system/fake-backend/indexed-db-fake-backend-data';

/**
 * Binds Payments' port to its fake (docs/design/modules/payments.md). `FakeCardPaymentsApi` is
 * also provided as itself, so the fakes that charge and refund as the backend (Orders,
 * Membership, Gift Cards, Problem Reports) reach its session-free seams, and Demo its "refuse
 * the next charge" and "make a refund arrive now". Needs System's fake backend, Clock, Scheduler
 * and RandomSource, and the Account providers' `FakeSignedInCustomer`.
 */
export const PAYMENTS_PROVIDERS: readonly Provider[] = [
    {
        provide: FakeCardPaymentsApi,
        useFactory: (
            backend: IndexedDbFakeBackendData,
            signedIn: FakeSignedInCustomer,
            clock: Clock,
            random: RandomSource,
            scheduler: Scheduler,
        ): FakeCardPaymentsApi =>
            new FakeCardPaymentsApi(backend, signedIn, clock, random, scheduler),
        deps: [IndexedDbFakeBackendData, FakeSignedInCustomer, Clock, RandomSource, Scheduler],
    },
    { provide: CardPaymentsApi, useExisting: FakeCardPaymentsApi },
    {
        provide: ACCOUNT_DELETION_HOOKS,
        useFactory: (fake: FakeCardPaymentsApi): IAccountDeletionHook => fake,
        deps: [FakeCardPaymentsApi],
        multi: true,
    },
];
