import type { Provider } from '@angular/core';

import { GiftCardsApi } from '../../application-core/gift-cards/gift-cards-api';
import { RandomSource } from '../../application-core/system/randomness/random-source';
import { Clock } from '../../application-core/system/time/clock';
import { FakeSignedInCustomer } from '../../infrastructure/account/signed-in-customer';
import { FakeCreditsApi } from '../../infrastructure/credits/fake-credits-api';
import { FakeGiftCardsApi } from '../../infrastructure/gift-cards/fake-gift-cards-api';
import { FakeCardPaymentsApi } from '../../infrastructure/payments/fake-card-payments-api';
import { IndexedDbFakeBackendData } from '../../infrastructure/system/fake-backend/indexed-db-fake-backend-data';

/**
 * Binds Gift Cards' port to its fake (docs/design/modules/gift-cards.md), which charges through
 * the Payments fake and grants credits through the Credits fake's `ICreditGrants` seam. Needs
 * System's fake backend, Clock and RandomSource, the Account providers' `FakeSignedInCustomer`,
 * and the Payments and Credits providers.
 */
export const GIFT_CARDS_PROVIDERS: readonly Provider[] = [
    {
        provide: FakeGiftCardsApi,
        useFactory: (
            backend: IndexedDbFakeBackendData,
            signedIn: FakeSignedInCustomer,
            payments: FakeCardPaymentsApi,
            credits: FakeCreditsApi,
            clock: Clock,
            random: RandomSource,
        ): FakeGiftCardsApi =>
            new FakeGiftCardsApi(backend, signedIn, payments, credits, clock, random),
        deps: [
            IndexedDbFakeBackendData,
            FakeSignedInCustomer,
            FakeCardPaymentsApi,
            FakeCreditsApi,
            Clock,
            RandomSource,
        ],
    },
    { provide: GiftCardsApi, useExisting: FakeGiftCardsApi },
];
