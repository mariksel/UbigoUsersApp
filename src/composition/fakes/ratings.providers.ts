import type { Provider } from '@angular/core';

import { DeliveryPartsApi } from '../../application-core/orders/delivery-parts-api';
import { OrderArrangementsApi } from '../../application-core/orders/order-arrangements-api';
import { OrdersApi } from '../../application-core/orders/orders-api';
import { AccountFailure } from '../../application-core/account/account-failure';
import type { ReviewSessionFailure } from '../../application-core/ratings/ratings-api';
import { RatingsApi } from '../../application-core/ratings/ratings-api';
import { Clock } from '../../application-core/system/time/clock';
import type { CustomerId } from '../../domain/account/customer-id';
import { ReviewerName } from '../../domain/restaurants/reviewer-name';
import type { Result } from '../../domain/system/results/result';
import { fail, succeed } from '../../domain/system/results/result';
import type { IAccountDeletionHook } from '../../infrastructure/account/account-deletion-hook';
import type { IPersistedAccount } from '../../infrastructure/account/persisted-account';
import { ACCOUNTS_STORE } from '../../infrastructure/account/persisted-account';
import { FakeSignedInCustomer } from '../../infrastructure/account/signed-in-customer';
import { FakeRatingsApi } from '../../infrastructure/ratings/fake-ratings-api';
import { ReviewerNames } from '../../infrastructure/ratings/reviewer-names';
import { SignedInReviewer } from '../../infrastructure/ratings/signed-in-reviewer';
import { FakeRatingTallies } from '../../infrastructure/restaurants/fake-rating-tallies';
import { FakeReviews } from '../../infrastructure/restaurants/fake-reviews';
import type { FakeStore } from '../../infrastructure/system/fake-backend/fake-store';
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
 * The names public reviews show, from the Account fake's accounts: the first name and last
 * initial (FND-85). Ratings does not use Account, so the composition root joins them here.
 */
export class AccountReviewerNames extends ReviewerNames {
    private readonly accounts: FakeStore<IPersistedAccount>;

    constructor(backend: IndexedDbFakeBackendData) {
        super();
        this.accounts = backend.store(ACCOUNTS_STORE);
    }

    async nameOf(customerId: string): Promise<ReviewerName | undefined> {
        const account = await this.accounts.get(customerId);
        const firstName = account?.firstName ?? null;
        const lastName = account?.lastName ?? null;
        if (firstName === null || lastName === null) {
            return undefined;
        }
        return ReviewerName.of(firstName, lastName);
    }
}

/**
 * The customer who changes their own reviews (U221): the Account fake's signed-in customer, or
 * `session.ended` when no one is. Ratings does not use Account, so the composition root joins
 * them here.
 */
export class AccountSignedInReviewer extends SignedInReviewer {
    constructor(private readonly signedIn: Pick<FakeSignedInCustomer, 'customerId'>) {
        super();
    }

    async customerId(): Promise<Result<string, ReviewSessionFailure>> {
        const customerId = await this.signedIn.customerId();
        return customerId === undefined ? fail(AccountFailure.SessionEnded) : succeed(customerId);
    }
}

/**
 * Binds Ratings' port to its fake (docs/design/modules/ratings.md), with the names its public
 * reviews show and the signed-in customer who edits theirs (U221), and adds Ratings' account
 * deletion hook, so deleting an account removes its ratings. Needs System's fake backend and
 * Clock, Orders' `OrdersApi`, `DeliveryPartsApi` and `OrderArrangementsApi`, the
 * `FakeRatingTallies` and `FakeReviews` the Restaurants providers give, and the Account
 * providers.
 */
export const RATINGS_PROVIDERS: readonly Provider[] = [
    {
        provide: ReviewerNames,
        useFactory: (backend: IndexedDbFakeBackendData): ReviewerNames =>
            new AccountReviewerNames(backend),
        deps: [IndexedDbFakeBackendData],
    },
    {
        provide: SignedInReviewer,
        useFactory: (signedIn: FakeSignedInCustomer): SignedInReviewer =>
            new AccountSignedInReviewer(signedIn),
        deps: [FakeSignedInCustomer],
    },
    {
        provide: FakeRatingsApi,
        useFactory: (
            backend: IndexedDbFakeBackendData,
            orders: OrdersApi,
            deliveries: DeliveryPartsApi,
            arrangements: OrderArrangementsApi,
            tallies: FakeRatingTallies,
            reviews: FakeReviews,
            names: ReviewerNames,
            reviewer: SignedInReviewer,
            clock: Clock,
        ): FakeRatingsApi =>
            new FakeRatingsApi(backend, {
                orders,
                deliveries,
                arrangements,
                tallies,
                reviews,
                names,
                reviewer,
                clock,
            }),
        deps: [
            IndexedDbFakeBackendData,
            OrdersApi,
            DeliveryPartsApi,
            OrderArrangementsApi,
            FakeRatingTallies,
            FakeReviews,
            ReviewerNames,
            SignedInReviewer,
            Clock,
        ],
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
