import type { Provider } from '@angular/core';

import { RestaurantsApi } from '../../application-core/restaurants/restaurants-api';
import { Clock } from '../../application-core/system/time/clock';
import { FakeRatingTallies } from '../../infrastructure/restaurants/fake-rating-tallies';
import { FakeRestaurantsApi } from '../../infrastructure/restaurants/fake-restaurants-api';
import { IndexedDbFakeBackendData } from '../../infrastructure/system/fake-backend/indexed-db-fake-backend-data';

/**
 * Binds Restaurants' port to its fake (docs/design/modules/restaurants.md), and provides the fake
 * backend's rating tallies, which the Ratings fake adds each food score to. Needs System's fake
 * backend and Clock bound.
 */
export const RESTAURANTS_PROVIDERS: readonly Provider[] = [
    {
        provide: FakeRatingTallies,
        useFactory: (backend: IndexedDbFakeBackendData): FakeRatingTallies =>
            new FakeRatingTallies(backend),
        deps: [IndexedDbFakeBackendData],
    },
    {
        provide: RestaurantsApi,
        useFactory: (
            backend: IndexedDbFakeBackendData,
            clock: Clock,
            tallies: FakeRatingTallies,
        ): RestaurantsApi => new FakeRestaurantsApi(backend, clock, tallies),
        deps: [IndexedDbFakeBackendData, Clock, FakeRatingTallies],
    },
];
