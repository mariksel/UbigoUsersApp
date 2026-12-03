import type { Provider } from '@angular/core';

import { OrdersApi } from '../../application-core/orders/orders-api';
import { RatingsApi } from '../../application-core/ratings/ratings-api';
import { Clock } from '../../application-core/system/time/clock';
import type { CustomerId } from '../../domain/account/customer-id';
import type { IAccountDeletionHook } from '../../infrastructure/account/account-deletion-hook';
import { FakeRatingsApi } from '../../infrastructure/ratings/fake-ratings-api';
import { FakeRatingTallies } from '../../infrastructure/restaurants/fake-rating-tallies';
import { IndexedDbFakeBackendData } from '../../infrastructure/system/fake-backend/indexed-db-fake-backend-data';
import { ACCOUNT_DELETION_HOOKS } from './account.providers';

/**
 * Deleting an account removes the customer's ratings; ratings never stop it. Ratings does not use
 * Account, so the composition root joins them here.
 */
class RatingsDeletionHook implements IAccountDeletionHook {
    constructor(private readonly ratings: FakeRatingsApi) {}

    hasActiveOrder(): Promise<boolean> {
        return Promise.resolve(false);
    }

    async eraseCustomer(customerId: CustomerId): Promise<void> {
        await this.ratings.eraseCustomer(customerId);
    }
}

/**
 * Binds Ratings' port to its fake (docs/design/modules/ratings.md), and adds Ratings' account
 * deletion hook, so deleting an account removes its ratings. Needs System's fake backend and
 * Clock, Orders' `OrdersApi`, the `FakeRatingTallies` the Restaurants providers give, and the
 * Account providers.
 */
export const RATINGS_PROVIDERS: readonly Provider[] = [
    {
        provide: FakeRatingsApi,
        useFactory: (
            backend: IndexedDbFakeBackendData,
            orders: OrdersApi,
            tallies: FakeRatingTallies,
            clock: Clock,
        ): FakeRatingsApi => new FakeRatingsApi(backend, orders, tallies, clock),
        deps: [IndexedDbFakeBackendData, OrdersApi, FakeRatingTallies, Clock],
    },
    { provide: RatingsApi, useExisting: FakeRatingsApi },
    {
        provide: ACCOUNT_DELETION_HOOKS,
        useFactory: (ratings: FakeRatingsApi): IAccountDeletionHook =>
            new RatingsDeletionHook(ratings),
        deps: [FakeRatingsApi],
        multi: true,
    },
];
