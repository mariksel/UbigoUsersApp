import type { Provider } from '@angular/core';

import type { IAccountDeletionHook } from '../../infrastructure/account/account-deletion-hook';
import { ACCOUNT_DELETION_HOOKS } from './account.providers';
import { CreditsApi } from '../../application-core/credits/credits-api';
import { RandomSource } from '../../application-core/system/randomness/random-source';
import { Clock } from '../../application-core/system/time/clock';
import { FakeSignedInCustomer } from '../../infrastructure/account/signed-in-customer';
import { FakeCreditsApi } from '../../infrastructure/credits/fake-credits-api';
import { IndexedDbFakeBackendData } from '../../infrastructure/system/fake-backend/indexed-db-fake-backend-data';

/**
 * Binds Credits' port to its fake (docs/design/modules/credits.md). `FakeCreditsApi` is also
 * provided as itself, so the fakes that grant credits (Promotions, Problem Reports, Gift Cards)
 * reach its `ICreditGrants` seam, and Demo its "expire a grant now". Needs System's fake backend,
 * Clock and RandomSource, and the Account providers' `FakeSignedInCustomer`.
 */
export const CREDITS_PROVIDERS: readonly Provider[] = [
    {
        provide: FakeCreditsApi,
        useFactory: (
            backend: IndexedDbFakeBackendData,
            signedIn: FakeSignedInCustomer,
            clock: Clock,
            random: RandomSource,
        ): FakeCreditsApi => new FakeCreditsApi(backend, signedIn, clock, random),
        deps: [IndexedDbFakeBackendData, FakeSignedInCustomer, Clock, RandomSource],
    },
    { provide: CreditsApi, useExisting: FakeCreditsApi },
    {
        provide: ACCOUNT_DELETION_HOOKS,
        useFactory: (fake: FakeCreditsApi): IAccountDeletionHook => fake,
        deps: [FakeCreditsApi],
        multi: true,
    },
];
