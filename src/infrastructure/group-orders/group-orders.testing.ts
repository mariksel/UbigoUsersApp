import { IDBFactory } from 'fake-indexeddb';

import type { SessionStore } from '../../application-core/account/session-store';
import type { IRestaurantPage } from '../../application-core/restaurants/restaurant-page';
import { RestaurantFailure } from '../../application-core/restaurants/restaurant-failure';
import { RestaurantsApi } from '../../application-core/restaurants/restaurants-api';
import { FixedRandomSource } from '../../application-core/system/randomness/fixed-random-source.testing';
import {
    MANUAL_CLOCK_START,
    ManualClock,
} from '../../application-core/system/time/manual-clock.testing';
import type { CustomerId } from '../../domain/account/customer-id';
import { Session } from '../../domain/account/session';
import { toSessionId } from '../../domain/account/session-id';
import type { IGroupRestaurant } from '../../domain/group-orders/group-restaurant';
import { TEST_MENU, testRestaurantFields } from '../../domain/restaurants/menu.testing';
import { PublicRating } from '../../domain/restaurants/public-rating';
import { RatingTally } from '../../domain/restaurants/rating-tally';
import { Restaurant } from '../../domain/restaurants/restaurant';
import { PhoneNumber } from '../../domain/system/albania/phone-number';
import { dummyInternational, DummyMobile } from '../../domain/system/albania/dummy-phone-numbers';
import type { RestaurantId } from '../../domain/system/ids/restaurant-id';
import type { NetworkFailure } from '../../domain/system/results/network-failure';
import type { Result } from '../../domain/system/results/result';
import { fail, succeed } from '../../domain/system/results/result';
import { IndexedDbSessionStore } from '../account/indexed-db-session-store';
import type { IPersistedAccount } from '../account/persisted-account';
import { ACCOUNTS_STORE } from '../account/persisted-account';
import { FakeSignedInCustomer } from '../account/signed-in-customer';
import { testFakeBackend } from '../system/fake-backend/fake-backend.testing';
import type { IndexedDbFakeBackendData } from '../system/fake-backend/indexed-db-fake-backend-data';
import { FakeGroupOrdersApi } from './fake-group-orders-api';

/** How many fractions the random source cycles through: enough for 32 different IDs. */
const FRACTION_COUNT = 32;

/** Fractions that make a different ID each time, for the first 32 IDs. */
const FRACTIONS = Array.from({ length: FRACTION_COUNT }, (_, index) => index / FRACTION_COUNT);

/** A restaurant's page as the test Restaurants backend gives it: open, with the test menu. */
function pageOf(restaurant: IGroupRestaurant): IRestaurantPage {
    const base = testRestaurantFields();
    const found = Restaurant.create({
        ...base,
        id: restaurant.restaurantId,
        name: restaurant.name,
        position: restaurant.position,
    });
    const rating = PublicRating.of(RatingTally.none);
    return {
        restaurant: found,
        openness: { isOpen: true, closesAt: MANUAL_CLOCK_START },
        rating,
        delivery: null,
        menu: TEST_MENU,
    };
}

/**
 * The Restaurants backend for group order tests: it gives the pages of the restaurants it is
 * given, each with the test menu, and `restaurant.notFound` for any other.
 */
export class StubRestaurantsApi extends RestaurantsApi {
    private readonly pages = new Map<RestaurantId, IRestaurantPage>();

    /** Gives a page for a restaurant from now on. */
    has(...restaurants: readonly IGroupRestaurant[]): this {
        restaurants.forEach((restaurant) => {
            const page = pageOf(restaurant);
            this.pages.set(restaurant.restaurantId, page);
        });
        return this;
    }

    discover(): Promise<never> {
        const error = new Error('Not used in these tests.');
        return Promise.reject(error);
    }

    search(): Promise<never> {
        const error = new Error('Not used in these tests.');
        return Promise.reject(error);
    }

    reviews(): Promise<never> {
        const error = new Error('Not used in these tests.');
        return Promise.reject(error);
    }

    ubigoSuggestions(): Promise<never> {
        const error = new Error('Not used in these tests.');
        return Promise.reject(error);
    }

    restaurant(
        restaurantId: RestaurantId,
    ): Promise<Result<IRestaurantPage, RestaurantFailure | NetworkFailure>> {
        const page = this.pages.get(restaurantId);
        const result = page === undefined ? fail(RestaurantFailure.NotFound) : succeed(page);
        return Promise.resolve(result);
    }
}

/** The Group Orders fake over a fake backend, with what it uses, for a test. */
export interface ITestGroupOrders {
    readonly backend: IndexedDbFakeBackendData;
    readonly factory: IDBFactory;
    readonly clock: ManualClock;
    readonly sessions: SessionStore;
    readonly restaurants: StubRestaurantsApi;
    readonly groupOrders: FakeGroupOrdersApi;
}

/** The Group Orders fake over a fresh fake backend, or the storage given, as after a restart. */
export function testGroupOrders(factory = new IDBFactory()): ITestGroupOrders {
    const { backend } = testFakeBackend(factory);
    const clock = new ManualClock();
    const sessions = new IndexedDbSessionStore(backend);
    const customers = new FakeSignedInCustomer(backend, sessions);
    const restaurants = new StubRestaurantsApi();
    const random = new FixedRandomSource(FRACTIONS);
    const groupOrders = new FakeGroupOrdersApi(backend, customers, restaurants, clock, random);
    return { backend, factory, clock, sessions, restaurants, groupOrders };
}

/** Gives a customer an account, named or not, as signing up with the Account fake would. */
export async function withAccount(
    { backend }: ITestGroupOrders,
    customerId: CustomerId,
    firstName: string | null = null,
    lastName: string | null = null,
): Promise<void> {
    const sessionId = toSessionId(`session-of-${customerId}`);
    const accounts = backend.store(ACCOUNTS_STORE);
    const account: IPersistedAccount = {
        schemaVersion: 1,
        customerId,
        phoneNumber: dummyInternational(DummyMobile.DemoCustomer),
        firstName,
        lastName,
        createdAt: '2026-11-01T09:00:00.000Z',
        sessionIds: [sessionId],
    };
    await accounts.put(account);
}

/** Signs a customer in on the device, with an account, as the Account fake would. */
export async function signInAs(
    fake: ITestGroupOrders,
    customerId: CustomerId,
    firstName: string | null = null,
    lastName: string | null = null,
): Promise<void> {
    await withAccount(fake, customerId, firstName, lastName);
    const sessionId = toSessionId(`session-of-${customerId}`);
    const phoneNumber = PhoneNumber.create({
        international: dummyInternational(DummyMobile.DemoCustomer),
    });
    const startedAt = fake.clock.now();
    const session = Session.create({ sessionId, customerId, phoneNumber, startedAt });
    await fake.sessions.saveSession(session);
}
