import { afterEach, describe, expect, it } from 'vitest';

import type { IDiscovery } from '../../application-core/restaurants/discovery';
import { RestaurantFailure } from '../../application-core/restaurants/restaurant-failure';
import type { ISearchResults } from '../../application-core/restaurants/search-results';
import { ManualClock } from '../../application-core/system/time/manual-clock.testing';
import { Cuisine } from '../../domain/restaurants/cuisine';
import { toStars } from '../../domain/restaurants/numbers';
import { toRestaurantId } from '../../domain/system/ids/restaurant-id';
import { NetworkFailure } from '../../domain/system/results/network-failure';
import type { FailureCode, Result } from '../../domain/system/results/result';
import { Instant } from '../../domain/system/time/instant';
import type { ITestFakeBackend } from '../system/fake-backend/fake-backend.testing';
import { testFakeBackend } from '../system/fake-backend/fake-backend.testing';
import { DEMO_PLACE, DURRES_PLACE, tiranaPlace } from './demo-place.testing';
import { FakeRatingTallies } from './fake-rating-tallies';
import { FakeRestaurantsApi } from './fake-restaurants-api';
import { SampleRestaurantId } from './sample-restaurants';

/** A December 2026 moment in Tirane, an hour ahead of UTC. */
function tiraneAt(hour: number, minute: number, day = 3): Instant {
    const epochMilliseconds = Date.UTC(2026, 11, day, hour - 1, minute);
    return Instant.ofEpochMilliseconds(epochMilliseconds);
}

/** The value of a result that must have succeeded. */
function succeeded<T>(result: Result<T, FailureCode>): T {
    if (!result.isOk) {
        throw new Error(`Expected success, not ${result.code}.`);
    }
    return result.value;
}

const namesOf = (discovery: IDiscovery | ISearchResults): readonly string[] =>
    discovery.restaurants.map(({ restaurant }) => restaurant.name);

/** The fake, its fake backend and its clock, for one test. */
interface IFixture {
    readonly api: FakeRestaurantsApi;
    readonly tallies: FakeRatingTallies;
    readonly test: ITestFakeBackend;
}

let opened: ITestFakeBackend[] = [];

/** The fake on fresh storage, its clock at a moment: 19:12 in Tirane, as in the mockups. */
function fixture(now: Instant = tiraneAt(19, 12)): IFixture {
    const test = testFakeBackend();
    opened = [...opened, test];
    const clock = new ManualClock(now);
    const tallies = new FakeRatingTallies(test.backend);
    const api = new FakeRestaurantsApi(test.backend, clock, tallies);
    return { api, tallies, test };
}

afterEach(async () => {
    const closing = opened.map(({ backend }) => backend.close());
    opened = [];
    await Promise.all(closing);
});

describe('discovering restaurants', () => {
    it('lists the seven open restaurants first, then Mira Sweets, closed until 08:00', async () => {
        const { api } = fixture();

        const result = await api.discover(DEMO_PLACE, null);

        const discovery = succeeded(result);
        const mira = discovery.restaurants.at(-1);
        const opensAt = tiraneAt(8, 0, 4);
        const names = namesOf(discovery);
        expect(names).toEqual([
            'Pizzeria Vesa',
            'Byrektore Lulja',
            'Zgara e Agimit',
            'Kodra Burger Co.',
            'Hana Sushi Bar',
            'Bowl & Leaf',
            'Kafe Drita',
            'Mira Sweets',
        ]);
        expect(mira?.openness).toEqual({ isOpen: false, opensAt });
    });

    it('lists closed restaurants by when they open, in the early morning', async () => {
        const earlyMorning = tiraneAt(6, 30);
        const { api } = fixture(earlyMorning);

        const result = await api.discover(DEMO_PLACE, null);

        const discovery = succeeded(result);
        const names = namesOf(discovery);
        expect(names).toEqual([
            'Byrektore Lulja',
            'Kafe Drita',
            'Mira Sweets',
            'Bowl & Leaf',
            'Kodra Burger Co.',
            'Pizzeria Vesa',
            'Zgara e Agimit',
            'Hana Sushi Bar',
        ]);
    });

    it('gives each card its rating, fee and time, as the mockups show them', async () => {
        const { api } = fixture();

        const result = await api.discover(DEMO_PLACE, null);

        const vesa = succeeded(result).restaurants[0]!;
        const closesAt = tiraneAt(23, 0);
        expect(vesa.rating).toMatchObject({ average: 4.7, ratingCount: 320 });
        expect(vesa.delivery.fee).toBe(150);
        expect(vesa.delivery.earliest.milliseconds).toBe(25 * 60_000);
        expect(vesa.delivery.latest.milliseconds).toBe(35 * 60_000);
        expect(vesa.openness).toEqual({ isOpen: true, closesAt });
    });

    it('filters by food category, and offers every category that delivers', async () => {
        const { api } = fixture();

        const result = await api.discover(DEMO_PLACE, Cuisine.Burgers);

        const discovery = succeeded(result);
        const names = namesOf(discovery);
        expect(names).toEqual(['Kodra Burger Co.']);
        expect(discovery.categories).toEqual([
            Cuisine.Pizza,
            Cuisine.Byrek,
            Cuisine.Grill,
            Cuisine.Burgers,
            Cuisine.Sushi,
            Cuisine.Healthy,
            Cuisine.Coffee,
            Cuisine.Desserts,
        ]);
    });

    it('finds a restaurant by a cuisine that is not its food category', async () => {
        const { api } = fixture();

        const result = await api.discover(DEMO_PLACE, Cuisine.Italian);

        const discovery = succeeded(result);
        const names = namesOf(discovery);
        expect(names).toEqual(['Pizzeria Vesa']);
    });

    it('finds none in Durrës, and offers no category there', async () => {
        const { api } = fixture();

        const result = await api.discover(DURRES_PLACE, null);

        expect(result).toEqual({ isOk: true, value: { restaurants: [], categories: [] } });
    });

    it('leaves out a restaurant more than 7 km away', async () => {
        const { api } = fixture();
        const farEast = tiranaPlace(41.3265, 19.8125 + 6800 / 83_540);

        const result = await api.discover(farEast, null);

        const discovery = succeeded(result);
        const names = namesOf(discovery);
        expect(names).not.toContain('Kafe Drita');
        expect(names).not.toContain('Pizzeria Vesa');
        expect(names).toContain('Byrektore Lulja');
    });
});

describe('a restaurant’s public rating', () => {
    it('adds the food scores customers sent to the seeded ratings', async () => {
        const { api, tallies } = fixture();
        const one = toStars(1);
        const adding = Array.from({ length: 5 }, () =>
            tallies.addFoodScore(SampleRestaurantId.BowlAndLeaf, one),
        );
        await Promise.all(adding);

        const discovery = await api.discover(DEMO_PLACE, Cuisine.Healthy);
        const page = await api.restaurant(SampleRestaurantId.BowlAndLeaf, DEMO_PLACE);

        const listed = succeeded(discovery).restaurants[0]!;
        const { rating } = succeeded(page);
        expect(listed.rating).toMatchObject({ average: 4.4, ratingCount: 95 });
        expect(rating).toMatchObject({ average: 4.4, ratingCount: 95 });
    });
});

describe('searching', () => {
    it('finds restaurants by name or cuisine, and dishes by name', async () => {
        const { api } = fixture();

        const result = await api.search(DEMO_PLACE, 'Pizza');

        const results = succeeded(result);
        const dishes = results.dishes.map(
            ({ listing, item }) => `${listing.restaurant.name}: ${item.name}`,
        );
        const names = namesOf(results);
        expect(names).toEqual(['Pizzeria Vesa']);
        expect(dishes).toEqual(['Pizzeria Vesa: Pepperoni pizza']);
    });

    it.each<[string, readonly string[], readonly string[]]>([
        [
            'BYREK',
            ['Byrektore Lulja'],
            [
                'Byrek with spinach',
                'Byrek with cheese',
                'Byrek with minced meat',
                'Byrek with tomato and onion',
                'Byrek with leeks',
            ],
        ],
        ['fergese', [], ['Fërgesë']],
        ['coffee', ['Kafe Drita'], ['Turkish coffee']],
        [
            'salad',
            ['Bowl & Leaf'],
            ['Caesar salad', 'Greek salad', "Shepherd's salad", 'Garden salad'],
        ],
        ['   ', [], []],
        ['calzone', [], []],
    ])('for %j finds restaurants %j and dishes %j', async (text, restaurants, dishes) => {
        const { api } = fixture();

        const result = await api.search(DEMO_PLACE, text);

        const results = succeeded(result);
        const names = namesOf(results);
        const dishNames = results.dishes.map(({ item }) => item.name);
        expect(names).toEqual(restaurants);
        expect(dishNames).toEqual(dishes);
    });

    it('finds nothing where no restaurant delivers', async () => {
        const { api } = fixture();

        const result = await api.search(DURRES_PLACE, 'pizza');

        expect(result).toEqual({ isOk: true, value: { restaurants: [], dishes: [] } });
    });
});

describe('a restaurant’s page', () => {
    it('gives the restaurant, its menu, and its delivery to the place', async () => {
        const { api } = fixture();

        const result = await api.restaurant(SampleRestaurantId.PizzeriaVesa, DEMO_PLACE);

        const page = succeeded(result);
        const categories = page.menu.categories.map((category) => category.name).toArray();
        expect(page.restaurant.name).toBe('Pizzeria Vesa');
        expect(categories).toEqual(['Popular', 'Pizzas', 'Salads', 'Desserts', 'Drinks']);
        expect(page.delivery?.fee).toBe(150);
        expect(page.rating).toMatchObject({ average: 4.7, ratingCount: 320 });
    });

    it('has no delivery without a place', async () => {
        const { api } = fixture();

        const result = await api.restaurant(SampleRestaurantId.KafeDrita, null);

        const page = succeeded(result);
        expect(page.delivery).toBeNull();
    });

    it('has no delivery to a place it does not deliver to, and its menu can still be read', async () => {
        const { api } = fixture();

        const result = await api.restaurant(SampleRestaurantId.KafeDrita, DURRES_PLACE);

        const page = succeeded(result);
        expect(page.delivery).toBeNull();
        expect(page.menu.allItems().size).toBe(8);
    });

    it('says when a closed restaurant opens, and still gives its menu', async () => {
        const { api } = fixture();

        const result = await api.restaurant(SampleRestaurantId.MiraSweets, DEMO_PLACE);

        const page = succeeded(result);
        const opensAt = tiraneAt(8, 0, 4);
        expect(page.openness).toEqual({ isOpen: false, opensAt });
        expect(page.menu.allItems().size).toBe(8);
    });

    it('refuses a restaurant that does not exist', async () => {
        const { api } = fixture();
        const unknown = toRestaurantId('pizzeria-nowhere');

        const result = await api.restaurant(unknown, DEMO_PLACE);

        expect(result).toEqual({ isOk: false, code: RestaurantFailure.NotFound });
    });
});

describe('failing the next call', () => {
    it.each<[string, (api: FakeRestaurantsApi) => Promise<Result<unknown, FailureCode>>]>([
        [
            'discover',
            (api): Promise<Result<unknown, FailureCode>> => api.discover(DEMO_PLACE, null),
        ],
        [
            'search',
            (api): Promise<Result<unknown, FailureCode>> => api.search(DEMO_PLACE, 'pizza'),
        ],
        [
            'restaurant',
            (api): Promise<Result<unknown, FailureCode>> =>
                api.restaurant(SampleRestaurantId.PizzeriaVesa, DEMO_PLACE),
        ],
    ])('fails %s once with network.unavailable, then answers', async (_name, call) => {
        const { api, test } = fixture();
        test.backend.failNextCall();

        const failed = await call(api);
        const answered = await call(api);

        expect(failed).toEqual({ isOk: false, code: NetworkFailure.Unavailable });
        expect(answered.isOk).toBe(true);
    });
});
