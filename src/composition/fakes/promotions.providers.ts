import type { Provider } from '@angular/core';

import { PromotionsApi } from '../../application-core/promotions/promotions-api';
import { RandomSource } from '../../application-core/system/randomness/random-source';
import { Clock } from '../../application-core/system/time/clock';
import { Scheduler } from '../../application-core/system/time/scheduler';
import { FakeSignedInCustomer } from '../../infrastructure/account/signed-in-customer';
import { FakeCreditsApi } from '../../infrastructure/credits/fake-credits-api';
import { FakeOfferFeed } from '../../infrastructure/promotions/fake-offer-feed';
import { FakePromotionsApi } from '../../infrastructure/promotions/fake-promotions-api';
import { SAMPLE_PROMOTIONS } from '../../infrastructure/promotions/sample-promotions';
import { FakeOfferSummaries } from '../../infrastructure/restaurants/fake-offer-summaries';
import {
    SAMPLE_RESTAURANTS_AND_SHOPS,
    UBIGO_STORE,
} from '../../infrastructure/restaurants/sample-restaurants';
import { IndexedDbFakeBackendData } from '../../infrastructure/system/fake-backend/indexed-db-fake-backend-data';

/** Every restaurant and shop the Restaurants fake can list, whose offer summaries are fed. */
const OFFER_PLACES = [...SAMPLE_RESTAURANTS_AND_SHOPS, UBIGO_STORE].map(
    (sample) => sample.restaurant,
);

/**
 * Binds Promotions' port to its fake (docs/design/modules/promotions.md), offering the sample
 * promotions. `FakePromotionsApi` is also provided as itself, for the Orders fake's
 * `IPromotionsSettlement` seam and Demo's hooks. `FakeOfferFeed` feeds the sample promotions'
 * offer summaries to the Restaurants providers' `FakeOfferSummaries`; the app initializer starts
 * it. Needs System's fake backend, Clock, Scheduler and RandomSource, the Account providers'
 * `FakeSignedInCustomer`, and the Credits providers' `FakeCreditsApi`, which pays stamp cards'
 * rewards as credits.
 */
export const PROMOTIONS_PROVIDERS: readonly Provider[] = [
    {
        provide: FakePromotionsApi,
        useFactory: (
            backend: IndexedDbFakeBackendData,
            signedIn: FakeSignedInCustomer,
            clock: Clock,
            random: RandomSource,
            grants: FakeCreditsApi,
        ): FakePromotionsApi =>
            new FakePromotionsApi({
                backend,
                signedIn,
                clock,
                random,
                grants,
                promotions: SAMPLE_PROMOTIONS,
            }),
        deps: [
            IndexedDbFakeBackendData,
            FakeSignedInCustomer,
            Clock,
            RandomSource,
            FakeCreditsApi,
        ],
    },
    { provide: PromotionsApi, useExisting: FakePromotionsApi },
    {
        provide: FakeOfferFeed,
        useFactory: (
            backend: IndexedDbFakeBackendData,
            offers: FakeOfferSummaries,
            clock: Clock,
            scheduler: Scheduler,
        ): FakeOfferFeed =>
            new FakeOfferFeed({
                backend,
                offers,
                promotions: SAMPLE_PROMOTIONS,
                places: OFFER_PLACES,
                clock,
                scheduler,
            }),
        deps: [IndexedDbFakeBackendData, FakeOfferSummaries, Clock, Scheduler],
    },
];
