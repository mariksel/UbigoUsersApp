import type { Provider } from '@angular/core';

import type { IAccountDeletionHook } from '../../infrastructure/account/account-deletion-hook';
import { ACCOUNT_DELETION_HOOKS } from './account.providers';
import { MembershipApi } from '../../application-core/membership/membership-api';
import { RandomSource } from '../../application-core/system/randomness/random-source';
import { Clock } from '../../application-core/system/time/clock';
import { FakeSignedInCustomer } from '../../infrastructure/account/signed-in-customer';
import { FakeMembershipApi } from '../../infrastructure/membership/fake-membership-api';
import { FakeCardPaymentsApi } from '../../infrastructure/payments/fake-card-payments-api';
import { IndexedDbFakeBackendData } from '../../infrastructure/system/fake-backend/indexed-db-fake-backend-data';

/**
 * Binds Membership's port to its fake (docs/design/modules/membership.md). `FakeMembershipApi`
 * is also provided as itself, so the fakes that price as the backend (Orders, Promotions) ask
 * whether a customer is a member with no session. Needs System's fake backend, Clock and
 * RandomSource, the Account providers' `FakeSignedInCustomer` and the Payments providers.
 */
export const MEMBERSHIP_PROVIDERS: readonly Provider[] = [
    {
        provide: FakeMembershipApi,
        useFactory: (
            backend: IndexedDbFakeBackendData,
            signedIn: FakeSignedInCustomer,
            payments: FakeCardPaymentsApi,
            clock: Clock,
            random: RandomSource,
        ): FakeMembershipApi => new FakeMembershipApi(backend, signedIn, payments, clock, random),
        deps: [
            IndexedDbFakeBackendData,
            FakeSignedInCustomer,
            FakeCardPaymentsApi,
            Clock,
            RandomSource,
        ],
    },
    { provide: MembershipApi, useExisting: FakeMembershipApi },
    {
        provide: ACCOUNT_DELETION_HOOKS,
        useFactory: (fake: FakeMembershipApi): IAccountDeletionHook => fake,
        deps: [FakeMembershipApi],
        multi: true,
    },
];
