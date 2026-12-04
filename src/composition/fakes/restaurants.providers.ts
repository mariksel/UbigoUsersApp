import type { Provider } from '@angular/core';

import { RestaurantsApi } from '../../application-core/restaurants/restaurants-api';
import { MembershipApi } from '../../application-core/membership/membership-api';
import { RandomSource } from '../../application-core/system/randomness/random-source';
import { Clock } from '../../application-core/system/time/clock';
import { FakeSignedInCustomer } from '../../infrastructure/account/signed-in-customer';
import { ORDERS_STORE } from '../../infrastructure/orders/orders-store';
import { FakeOfferSummaries } from '../../infrastructure/restaurants/fake-offer-summaries';
import { FakeRatingTallies } from '../../infrastructure/restaurants/fake-rating-tallies';
import { FakeRestaurantsApi } from '../../infrastructure/restaurants/fake-restaurants-api';
import { FakeReviews } from '../../infrastructure/restaurants/fake-reviews';
import { FakeWarehouses } from '../../infrastructure/restaurants/fake-warehouses';
import { MemberCheck } from '../../infrastructure/restaurants/member-check';
import { NewCustomerCheck } from '../../infrastructure/restaurants/new-customer-check';
import type { ISampleRestaurant } from '../../infrastructure/restaurants/sample-restaurants';
import {
    SAMPLE_RESTAURANTS,
    SAMPLE_RESTAURANTS_AND_SHOPS,
    UBIGO_STORE,
} from '../../infrastructure/restaurants/sample-restaurants';
import {
    SampleShopsRestaurantsApi,
    SampleShopsSwitch,
} from '../../infrastructure/restaurants/sample-shops';
import { IndexedDbFakeBackendData } from '../../infrastructure/system/fake-backend/indexed-db-fake-backend-data';

/**
 * Whether the signed-in customer is a member now, from Membership's port: a guest, or a failed
 * read, is not. Restaurants may not use Membership, so the composition root joins them here.
 */
export class MembershipMemberCheck extends MemberCheck {
    constructor(
        private readonly membership: Pick<MembershipApi, 'isMemberAt'>,
        private readonly clock: Clock,
    ) {
        super();
    }

    async isSignedInMember(): Promise<boolean> {
        const now = this.clock.now();
        const result = await this.membership.isMemberAt(now);
        return result.isOk && result.value;
    }
}

/**
 * Whether the signed-in customer is new: they have no order in the Orders fake's `orders` store,
 * as the Checkout fake counts earlier orders for the first-order offer. A guest is not counted
 * as new. Restaurants may not use Orders, so the composition root joins them here.
 */
export class OrdersNewCustomerCheck extends NewCustomerCheck {
    constructor(
        private readonly backend: IndexedDbFakeBackendData,
        private readonly signedIn: Pick<FakeSignedInCustomer, 'customerId'>,
    ) {
        super();
    }

    async isSignedInNewCustomer(): Promise<boolean> {
        const customerId = await this.signedIn.customerId();
        if (customerId === undefined) {
            return false;
        }
        const orders = await this.backend.store(ORDERS_STORE).getAll();
        return !orders.some((order) => order.customerId === customerId);
    }
}

/**
 * Binds Restaurants' port to its fake (docs/design/modules/restaurants.md), and provides the fake
 * backend's stores that other fakes feed or read: the rating tallies and public reviews, which
 * the Ratings fake adds to; the offer summaries, which the Promotions fake sets; and Ubigo's
 * warehouses and their stock, which the Orders fake reads and reserves; and Demo's switch for
 * the sample shops, which picks the catalogue the restaurants port serves: with the shops, it
 * lists Ubigo's store among them (U197). Needs System's fake backend,
 * Clock and RandomSource bound, Membership's port, which tells the Restaurants fake whether the
 * customer is a member, and Account's `FakeSignedInCustomer`, with the Orders fake's store, which
 * tell it whether the customer is new.
 */
export const RESTAURANTS_PROVIDERS: readonly Provider[] = [
    {
        provide: FakeRatingTallies,
        useFactory: (backend: IndexedDbFakeBackendData): FakeRatingTallies =>
            new FakeRatingTallies(backend),
        deps: [IndexedDbFakeBackendData],
    },
    {
        provide: FakeOfferSummaries,
        useFactory: (backend: IndexedDbFakeBackendData): FakeOfferSummaries =>
            new FakeOfferSummaries(backend),
        deps: [IndexedDbFakeBackendData],
    },
    {
        provide: FakeReviews,
        useFactory: (
            backend: IndexedDbFakeBackendData,
            clock: Clock,
            random: RandomSource,
        ): FakeReviews => new FakeReviews(backend, clock, random),
        deps: [IndexedDbFakeBackendData, Clock, RandomSource],
    },
    {
        provide: FakeWarehouses,
        useFactory: (backend: IndexedDbFakeBackendData): FakeWarehouses =>
            new FakeWarehouses(backend),
        deps: [IndexedDbFakeBackendData],
    },
    {
        provide: MemberCheck,
        useFactory: (membership: MembershipApi, clock: Clock): MemberCheck =>
            new MembershipMemberCheck(membership, clock),
        deps: [MembershipApi, Clock],
    },
    {
        provide: NewCustomerCheck,
        useFactory: (
            backend: IndexedDbFakeBackendData,
            signedIn: FakeSignedInCustomer,
        ): NewCustomerCheck => new OrdersNewCustomerCheck(backend, signedIn),
        deps: [IndexedDbFakeBackendData, FakeSignedInCustomer],
    },
    {
        provide: SampleShopsSwitch,
        useFactory: (backend: IndexedDbFakeBackendData): SampleShopsSwitch =>
            new SampleShopsSwitch(backend),
        deps: [IndexedDbFakeBackendData],
    },
    {
        provide: RestaurantsApi,
        useFactory: (
            backend: IndexedDbFakeBackendData,
            clock: Clock,
            tallies: FakeRatingTallies,
            offers: FakeOfferSummaries,
            reviews: FakeReviews,
            members: MemberCheck,
            newCustomers: NewCustomerCheck,
            shops: SampleShopsSwitch,
            warehouses: FakeWarehouses,
        ): RestaurantsApi => {
            const fakeOf = (catalogue: readonly ISampleRestaurant[]): RestaurantsApi =>
                new FakeRestaurantsApi(
                    backend,
                    clock,
                    tallies,
                    offers,
                    reviews,
                    members,
                    newCustomers,
                    warehouses,
                    catalogue,
                );
            const withoutShops = fakeOf(SAMPLE_RESTAURANTS);
            const withShops = fakeOf([...SAMPLE_RESTAURANTS_AND_SHOPS, UBIGO_STORE]);
            return new SampleShopsRestaurantsApi({ withoutShops, withShops }, shops);
        },
        deps: [
            IndexedDbFakeBackendData,
            Clock,
            FakeRatingTallies,
            FakeOfferSummaries,
            FakeReviews,
            MemberCheck,
            NewCustomerCheck,
            SampleShopsSwitch,
            FakeWarehouses,
        ],
    },
];
