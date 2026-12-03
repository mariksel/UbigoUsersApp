import { Injector } from '@angular/core';
import { afterEach, expect, it } from 'vitest';

import { RestaurantsApi } from '../../application-core/restaurants/restaurants-api';
import { Clock } from '../../application-core/system/time/clock';
import { ManualClock } from '../../application-core/system/time/manual-clock.testing';
import { FakeRatingTallies } from '../../infrastructure/restaurants/fake-rating-tallies';
import { FakeRestaurantsApi } from '../../infrastructure/restaurants/fake-restaurants-api';
import { testFakeBackend } from '../../infrastructure/system/fake-backend/fake-backend.testing';
import { IndexedDbFakeBackendData } from '../../infrastructure/system/fake-backend/indexed-db-fake-backend-data';
import { RESTAURANTS_PROVIDERS } from './restaurants.providers';

const TEST = testFakeBackend();

afterEach(async () => {
    await TEST.backend.close();
});

it('binds RestaurantsApi to its fake, and gives one rating tally to share', () => {
    const clock = new ManualClock();
    const injector = Injector.create({
        providers: [
            ...RESTAURANTS_PROVIDERS,
            { provide: IndexedDbFakeBackendData, useValue: TEST.backend },
            { provide: Clock, useValue: clock },
        ],
    });

    const api = injector.get(RestaurantsApi);
    const tallies = injector.get(FakeRatingTallies);
    const again = injector.get(FakeRatingTallies);

    expect(api).toBeInstanceOf(FakeRestaurantsApi);
    expect(tallies).toBe(again);
});
