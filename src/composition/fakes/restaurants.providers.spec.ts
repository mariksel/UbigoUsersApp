import { Injector } from '@angular/core';
import { afterEach, describe, expect, it } from 'vitest';

import type { ReadMembershipFailure } from '../../application-core/membership/membership-api';
import { MembershipApi } from '../../application-core/membership/membership-api';
import { RestaurantsApi } from '../../application-core/restaurants/restaurants-api';
import { FixedRandomSource } from '../../application-core/system/randomness/fixed-random-source.testing';
import { RandomSource } from '../../application-core/system/randomness/random-source';
import { Clock } from '../../application-core/system/time/clock';
import { ManualClock } from '../../application-core/system/time/manual-clock.testing';
import { FakeRatingTallies } from '../../infrastructure/restaurants/fake-rating-tallies';
import { FakeOfferSummaries } from '../../infrastructure/restaurants/fake-offer-summaries';
import { FakeReviews } from '../../infrastructure/restaurants/fake-reviews';
import { FakeWarehouses } from '../../infrastructure/restaurants/fake-warehouses';
import { SampleShopsRestaurantsApi } from '../../infrastructure/restaurants/sample-shops';
import { testFakeBackend } from '../../infrastructure/system/fake-backend/fake-backend.testing';
import { IndexedDbFakeBackendData } from '../../infrastructure/system/fake-backend/indexed-db-fake-backend-data';
import { AccountFailure } from '../../application-core/account/account-failure';
import type { Result } from '../../domain/system/results/result';
import { fail, succeed } from '../../domain/system/results/result';
import type { Instant } from '../../domain/system/time/instant';
import { MemberCheck } from '../../infrastructure/restaurants/member-check';
import { NewCustomerCheck } from '../../infrastructure/restaurants/new-customer-check';
import type { CustomerId } from '../../domain/account/customer-id';
import { toCustomerId } from '../../domain/account/customer-id';
import { DEMO_CUSTOMER_ID } from '../../infrastructure/account/persisted-account';
import { FakeSignedInCustomer } from '../../infrastructure/account/signed-in-customer';
import {
    MembershipMemberCheck,
    OrdersNewCustomerCheck,
    RESTAURANTS_PROVIDERS,
} from './restaurants.providers';

/** Membership's answer to whether the customer is a member, as a test says. */
class StubMembership implements Pick<MembershipApi, 'isMemberAt'> {
    /** The answer. */
    answer: Result<boolean, ReadMembershipFailure> = succeed(true);
    /** The moments asked about. */
    readonly asked: Instant[] = [];

    isMemberAt(at: Instant): Promise<Result<boolean, ReadMembershipFailure>> {
        this.asked.push(at);
        return Promise.resolve(this.answer);
    }
}

/** The customer the fake backend answers for, as a test says. */
class StubSignedIn implements Pick<FakeSignedInCustomer, 'customerId'> {
    constructor(private readonly signedIn: CustomerId | undefined) {}

    customerId(): Promise<CustomerId | undefined> {
        return Promise.resolve(this.signedIn);
    }
}

const TEST = testFakeBackend();

afterEach(async () => {
    await TEST.backend.close();
});

it('binds RestaurantsApi to its fake, with or without the sample shops, and gives one of each store other fakes share', () => {
    const clock = new ManualClock();
    const random = new FixedRandomSource([0.5]);
    const injector = Injector.create({
        providers: [
            ...RESTAURANTS_PROVIDERS,
            { provide: IndexedDbFakeBackendData, useValue: TEST.backend },
            { provide: Clock, useValue: clock },
            { provide: RandomSource, useValue: random },
            { provide: MembershipApi, useValue: new StubMembership() },
            { provide: FakeSignedInCustomer, useValue: new StubSignedIn(undefined) },
        ],
    });

    const api = injector.get(RestaurantsApi);
    const tallies = injector.get(FakeRatingTallies);
    const again = injector.get(FakeRatingTallies);

    const offers = injector.get(FakeOfferSummaries);
    const reviews = injector.get(FakeReviews);
    const warehouses = injector.get(FakeWarehouses);
    const sameOffers = injector.get(FakeOfferSummaries);
    const sameReviews = injector.get(FakeReviews);
    const sameWarehouses = injector.get(FakeWarehouses);
    expect(api).toBeInstanceOf(SampleShopsRestaurantsApi);
    expect(tallies).toBe(again);
    expect(offers).toBe(sameOffers);
    expect(reviews).toBe(sameReviews);
    expect(warehouses).toBe(sameWarehouses);
    const members = injector.get(MemberCheck);
    expect(members).toBeInstanceOf(MembershipMemberCheck);
    const newCustomers = injector.get(NewCustomerCheck);
    expect(newCustomers).toBeInstanceOf(OrdersNewCustomerCheck);
});

describe("the member check, from Membership's port", () => {
    it.each<[string, Result<boolean, ReadMembershipFailure>, boolean]>([
        ['a member', succeed(true), true],
        ['a customer who is not a member', succeed(false), false],
        ['a guest', fail(AccountFailure.SessionEnded), false],
    ])('says whether %s is a member now: %s', async (_case, answer, isExpected) => {
        const clock = new ManualClock();
        const membership = new StubMembership();
        membership.answer = answer;
        const check = new MembershipMemberCheck(membership, clock);

        const isMember = await check.isSignedInMember();

        const now = clock.now();
        expect(isMember).toBe(isExpected);
        expect(membership.asked).toEqual([now]);
    });
});

describe("the new-customer check, from the Orders fake's orders", () => {
    it.each<[string, CustomerId | undefined, boolean]>([
        ['the demo customer, who has ordered', DEMO_CUSTOMER_ID, false],
        ['a customer who never ordered', toCustomerId('customer-new'), true],
        ['a guest', undefined, false],
    ])('says whether %s is new', async (_case, customerId, isExpected) => {
        const signedIn = new StubSignedIn(customerId);
        const check = new OrdersNewCustomerCheck(TEST.backend, signedIn);

        const isNew = await check.isSignedInNewCustomer();

        expect(isNew).toBe(isExpected);
    });
});
