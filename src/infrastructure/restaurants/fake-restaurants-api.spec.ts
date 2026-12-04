import { afterEach, describe, expect, it } from 'vitest';

import type { IDiscovery } from '../../application-core/restaurants/discovery';
import { RestaurantFailure } from '../../application-core/restaurants/restaurant-failure';
import type { ISearchResults } from '../../application-core/restaurants/search-results';
import { ManualClock } from '../../application-core/system/time/manual-clock.testing';
import { ReviewerName } from '../../domain/restaurants/reviewer-name';
import { ListFilterKind } from '../../application-core/restaurants/list-filter';
import { ListSort } from '../../application-core/restaurants/list-sort';
import type { IListView } from '../../application-core/restaurants/list-view';
import { QuickFilter } from '../../application-core/restaurants/quick-filter';
import { SuggestionScreen } from '../../application-core/restaurants/suggestion-screen';
import { Cuisine } from '../../domain/restaurants/cuisine';
import { toPriceLevel, toStars } from '../../domain/restaurants/numbers';
import { OfferSummary } from '../../domain/restaurants/offer-summary';
import type { IPlaceOffer } from '../../domain/restaurants/place-offer';
import { toMenuItemId } from '../../domain/restaurants/menu-item-id';
import { RestaurantKind } from '../../domain/restaurants/restaurant-kind';
import { toWarehouseId } from '../../domain/restaurants/warehouse-id';
import { toRestaurantId } from '../../domain/system/ids/restaurant-id';
import { toCount } from '../../domain/system/math/math';
import { NetworkFailure } from '../../domain/system/results/network-failure';
import type { FailureCode, Result } from '../../domain/system/results/result';
import { Instant } from '../../domain/system/time/instant';
import type { ITestFakeBackend } from '../system/fake-backend/fake-backend.testing';
import { testFakeBackend } from '../system/fake-backend/fake-backend.testing';
import { SeededRandomSource } from '../system/randomness/seeded-random-source';
import { DEMO_PLACE, DURRES_PLACE, tiranaPlace } from './demo-place.testing';
import { FakeOfferSummaries } from './fake-offer-summaries';
import { FakeRatingTallies } from './fake-rating-tallies';
import { FakeReviews } from './fake-reviews';
import { FakeRestaurantsApi } from './fake-restaurants-api';
import { FakeWarehouses } from './fake-warehouses';
import { MemberCheck } from './member-check';
import { NewCustomerCheck } from './new-customer-check';
import type { ISampleRestaurant } from './sample-restaurants';
import {
    SAMPLE_RESTAURANTS,
    SAMPLE_SHOPS,
    SampleRestaurantId,
    SampleShopId,
    UBIGO_STORE,
} from './sample-restaurants';
import { UBIGO_STORE_ID } from './ubigo-store';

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

/** Whether the customer is a member, as a test says. */
class StubMemberCheck extends MemberCheck {
    /** Whether the customer is a member now. */
    isMember = false;

    isSignedInMember(): Promise<boolean> {
        return Promise.resolve(this.isMember);
    }
}

/** Whether the customer is new, as a test says. */
class StubNewCustomerCheck extends NewCustomerCheck {
    /** Whether the customer has never ordered. */
    isNew = false;

    isSignedInNewCustomer(): Promise<boolean> {
        return Promise.resolve(this.isNew);
    }
}

/** The fake, its fake backend and its clock, for one test. */
interface IFixture {
    readonly api: FakeRestaurantsApi;
    readonly tallies: FakeRatingTallies;
    readonly offers: FakeOfferSummaries;
    readonly reviews: FakeReviews;
    readonly members: StubMemberCheck;
    readonly newCustomers: StubNewCustomerCheck;
    readonly warehouses: FakeWarehouses;
    readonly test: ITestFakeBackend;
}

let opened: ITestFakeBackend[] = [];

/** The fake on fresh storage, its clock at a moment: 19:12 in Tirane, as in the mockups. */
function fixture(
    now: Instant = tiraneAt(19, 12),
    catalogue: readonly ISampleRestaurant[] = SAMPLE_RESTAURANTS,
): IFixture {
    const test = testFakeBackend();
    opened = [...opened, test];
    const clock = new ManualClock(now);
    const tallies = new FakeRatingTallies(test.backend);
    const offers = new FakeOfferSummaries(test.backend);
    const random = new SeededRandomSource(1);
    const reviews = new FakeReviews(test.backend, clock, random);
    const members = new StubMemberCheck();
    const newCustomers = new StubNewCustomerCheck();
    const warehouses = new FakeWarehouses(test.backend);
    const api = new FakeRestaurantsApi(
        test.backend,
        clock,
        tallies,
        offers,
        reviews,
        members,
        newCustomers,
        warehouses,
        catalogue,
    );
    return { api, tallies, offers, reviews, members, newCustomers, warehouses, test };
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

        expect(result).toEqual({
            isOk: true,
            value: { restaurants: [], categories: [], shopKinds: [] },
        });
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

/** Free delivery for every customer, as the Promotions fake sets it. */
const FREE_DELIVERY: readonly IPlaceOffer[] = [
    { isMemberOnly: false, isNewCustomersOnly: false, isFreeDelivery: true },
];
const FREE_DELIVERY_SUMMARY = OfferSummary.create({
    hasOffers: true,
    hasFreeDelivery: true,
    hasMemberDeals: false,
});
const EVENING = tiraneAt(19, 12);
const WITH_SHOPS = [...SAMPLE_RESTAURANTS, ...SAMPLE_SHOPS];

describe('sorting and filtering a list', () => {
    it('shows a member every place for free delivery, and others only free offers', async () => {
        const { api, members, offers } = fixture();
        await offers.setOffers(SampleRestaurantId.KafeDrita, FREE_DELIVERY);
        const view: IListView = {
            sort: null,
            filters: [{ kind: ListFilterKind.Quick, quick: QuickFilter.FreeDelivery }],
        };

        const other = await api.discover(DEMO_PLACE, null, view);
        members.isMember = true;
        const member = await api.discover(DEMO_PLACE, null, view);

        const forOthers = succeeded(other);
        const forMember = succeeded(member);
        const otherNames = namesOf(forOthers);
        const memberNames = namesOf(forMember);
        expect(otherNames).toEqual(['Kafe Drita']);
        expect(memberNames).toHaveLength(8);
    });

    it('shows only the places matching every filter turned on', async () => {
        const { api, offers } = fixture();
        await offers.setOffers(SampleRestaurantId.KafeDrita, FREE_DELIVERY);
        await offers.setOffers(SampleRestaurantId.HanaSushiBar, FREE_DELIVERY);
        const view: IListView = {
            sort: null,
            filters: [
                { kind: ListFilterKind.Quick, quick: QuickFilter.FreeDelivery },
                { kind: ListFilterKind.PriceLevel, priceLevels: [toPriceLevel(3)] },
            ],
        };

        const result = await api.discover(DEMO_PLACE, null, view);

        const discovery = succeeded(result);
        const names = namesOf(discovery);
        expect(names).toEqual(['Hana Sushi Bar']);
    });

    it('lists no restaurant with offers until the Promotions fake sets them', async () => {
        const { api } = fixture();

        const result = await api.discover(DEMO_PLACE, null);

        const discovery = succeeded(result);
        const withOffers = discovery.restaurants.filter(({ offers }) => offers.hasOffers);
        expect(withOffers).toEqual([]);
    });

    it("lists each restaurant's offer summary, and filters by free delivery", async () => {
        const { api, offers } = fixture();
        await offers.setOffers(SampleRestaurantId.KafeDrita, FREE_DELIVERY);
        const view: IListView = {
            sort: null,
            filters: [{ kind: ListFilterKind.Quick, quick: QuickFilter.FreeDelivery }],
        };

        const result = await api.discover(DEMO_PLACE, null, view);

        const discovery = succeeded(result);
        const names = namesOf(discovery);
        expect(names).toEqual(['Kafe Drita']);
        expect(discovery.restaurants[0]?.offers).toEqual(FREE_DELIVERY_SUMMARY);
    });

    it("counts a first-order offer in a new customer's summary only (I02-E08-003)", async () => {
        const { api, offers, newCustomers } = fixture();
        const firstOrder: IPlaceOffer = {
            isMemberOnly: false,
            isNewCustomersOnly: true,
            isFreeDelivery: false,
        };
        await offers.setOffers(SampleRestaurantId.PizzeriaVesa, [firstOrder]);
        const view: IListView = {
            sort: null,
            filters: [{ kind: ListFilterKind.Quick, quick: QuickFilter.HasOffers }],
        };

        const returning = await api.discover(DEMO_PLACE, null, view);
        newCustomers.isNew = true;
        const fresh = await api.discover(DEMO_PLACE, null, view);

        const forReturning = succeeded(returning);
        const forNew = succeeded(fresh);
        const returningNames = namesOf(forReturning);
        const newNames = namesOf(forNew);
        expect(returningNames).toEqual([]);
        expect(newNames).toEqual(['Pizzeria Vesa']);
    });

    it("shows a member-only deal as an offer in a member's summary only", async () => {
        const { api, offers, members } = fixture();
        const memberDeal: IPlaceOffer = {
            isMemberOnly: true,
            isNewCustomersOnly: false,
            isFreeDelivery: false,
        };
        await offers.setOffers(SampleRestaurantId.HanaSushiBar, [memberDeal]);

        const other = await api.search(DEMO_PLACE, 'hana');
        members.isMember = true;
        const member = await api.search(DEMO_PLACE, 'hana');

        const [forOther] = succeeded(other).restaurants;
        const [forMember] = succeeded(member).restaurants;
        const memberDealsOnly = OfferSummary.create({
            hasOffers: false,
            hasFreeDelivery: false,
            hasMemberDeals: true,
        });
        expect(forOther?.offers).toEqual(memberDealsOnly);
        expect(forMember?.offers.hasOffers).toBe(true);
    });

    it('sorts by delivery fee, cheapest first', async () => {
        const { api } = fixture();
        const view: IListView = { sort: ListSort.DeliveryFee, filters: [] };

        const result = await api.discover(DEMO_PLACE, null, view);

        const discovery = succeeded(result);
        const fees = discovery.restaurants.map(({ delivery }) => delivery.fee);
        const sortedFees = fees.toSorted((first, second) => first - second);
        expect(fees).toEqual(sortedFees);
        expect(fees).toHaveLength(8);
    });

    it('filters by price level, leaving the categories as they were', async () => {
        const { api } = fixture();
        const view: IListView = {
            sort: null,
            filters: [{ kind: ListFilterKind.PriceLevel, priceLevels: [toPriceLevel(3)] }],
        };

        const result = await api.discover(DEMO_PLACE, null, view);
        const all = await api.discover(DEMO_PLACE, null);

        const discovery = succeeded(result);
        const everything = succeeded(all);
        const names = namesOf(discovery);
        expect(names).toEqual(['Hana Sushi Bar']);
        expect(discovery.categories).toEqual(everything.categories);
    });

    it('filters by several price levels, showing only restaurants (U218, U219)', async () => {
        const catalogue = [...SAMPLE_RESTAURANTS, ...SAMPLE_SHOPS, UBIGO_STORE];
        const { api } = fixture(EVENING, catalogue);
        const view: IListView = {
            sort: null,
            filters: [
                {
                    kind: ListFilterKind.PriceLevel,
                    priceLevels: [toPriceLevel(1), toPriceLevel(3)],
                },
            ],
        };

        const result = await api.discover(DEMO_PLACE, null, view);

        const discovery = succeeded(result);
        const names = namesOf(discovery);
        const kinds = discovery.restaurants.map(({ restaurant }) => restaurant.kind);
        const levels = discovery.restaurants.map(({ restaurant }) => restaurant.priceLevel);
        expect(names).toEqual(['Byrektore Lulja', 'Hana Sushi Bar', 'Kafe Drita']);
        const isEveryRestaurant = kinds.every((kind) => kind === RestaurantKind.Restaurant);
        expect(isEveryRestaurant).toBe(true);
        expect(levels).toEqual([1, 3, 1]);
    });

    it("filters a search's restaurants and dishes alike", async () => {
        const morning = tiraneAt(9, 0);
        const { api } = fixture(morning);
        const view: IListView = {
            sort: null,
            filters: [{ kind: ListFilterKind.Quick, quick: QuickFilter.OpenNow }],
        };

        const all = await api.search(DEMO_PLACE, 'pizza');
        const open = await api.search(DEMO_PLACE, 'pizza', view);

        const everything = succeeded(all);
        const filtered = succeeded(open);
        expect(everything.dishes.length).toBeGreaterThan(0);
        expect(filtered.restaurants).toEqual([]);
        expect(filtered.dishes).toEqual([]);
    });
});

describe("Ubigo's store", () => {
    const withStore: readonly ISampleRestaurant[] = [...SAMPLE_RESTAURANTS, UBIGO_STORE];
    const threeAtNight = tiraneAt(3, 0);
    const farAway = tiranaPlace(41.4, 19.7);
    const napkinsId = toMenuItemId('ubigo-napkins');
    const westId = toWarehouseId('ubigo-tirana-west');

    it('is listed with the other places and open around the clock, at the flat fee', async () => {
        const { api } = fixture(threeAtNight, withStore);

        const result = await api.discover(DEMO_PLACE, RestaurantKind.Ubigo);

        const [store] = succeeded(result).restaurants;
        expect(store?.restaurant.id).toBe(UBIGO_STORE_ID);
        expect(store?.openness).toEqual({ isOpen: true, closesAt: null });
        expect(store?.delivery.fee).toBe(100);
        expect(store?.restaurant.neighbourhood).toBe('Laprakë');
    });

    it('is not listed where no warehouse is in range', async () => {
        const { api } = fixture(EVENING, withStore);

        const result = await api.discover(farAway, null);

        const discovery = succeeded(result);
        const names = namesOf(discovery);
        expect(names).not.toContain('Ubigo Store');
    });

    it('shows out of stock on its page the products no warehouse in range has', async () => {
        const { api, warehouses } = fixture(EVENING, withStore);
        const none = toCount(0);
        await warehouses.setQuantity(westId, napkinsId, none);

        const result = await api.restaurant(UBIGO_STORE_ID, DEMO_PLACE);

        const page = succeeded(result);
        const napkins = page.menu.item(napkinsId);
        expect(napkins?.isAvailable).toBe(false);
        expect(page.delivery?.fee).toBe(100);
    });

    it('has its page, without a delivery, where no warehouse is in range', async () => {
        const { api } = fixture(EVENING, withStore);

        const result = await api.restaurant(UBIGO_STORE_ID, farAway);

        const page = succeeded(result);
        expect(page.delivery).toBeNull();
        expect(page.restaurant.kind).toBe(RestaurantKind.Ubigo);
    });

    it.each([SuggestionScreen.Cart, SuggestionScreen.Checkout, SuggestionScreen.Tracking])(
        'suggests on the %s screen the products a warehouse in range has (FND-97)',
        async (screen) => {
            const { api, warehouses } = fixture(EVENING);
            const none = toCount(0);
            await warehouses.setQuantity(westId, napkinsId, none);

            const result = await api.ubigoSuggestions(DEMO_PLACE, screen);

            const ids = succeeded(result).map((product) => product.id);
            const storeIds = UBIGO_STORE.menu
                .allItems()
                .map((product) => product.id)
                .toArray();
            const others = storeIds.filter((id) => id !== napkinsId);
            expect(ids).toEqual(others);
        },
    );

    it('suggests nothing where no warehouse is in range (U204)', async () => {
        const { api } = fixture(EVENING, withStore);

        const result = await api.ubigoSuggestions(farAway, SuggestionScreen.Cart);

        expect(result).toEqual({ isOk: true, value: [] });
    });

    it('fails its suggestions when told to fail the next call', async () => {
        const { api, test } = fixture(EVENING, withStore);
        test.backend.failNextCall();

        const result = await api.ubigoSuggestions(DEMO_PLACE, SuggestionScreen.Cart);

        expect(result).toEqual({ isOk: false, code: NetworkFailure.Unavailable });
    });

    it('has its page, as the code holds it, without a place', async () => {
        const { api } = fixture(EVENING, withStore);

        const result = await api.restaurant(UBIGO_STORE_ID, null);

        const page = succeeded(result);
        const napkins = page.menu.item(napkinsId);
        expect(napkins?.isAvailable).toBe(true);
    });
});

describe('the shops catalogue', () => {
    it('lists the sample shops with the restaurants when given them', async () => {
        const { api } = fixture(EVENING, WITH_SHOPS);

        const result = await api.discover(DEMO_PLACE, null);

        const discovery = succeeded(result);
        const names = namesOf(discovery);
        expect(names).toContain('Market Fiku');
        expect(names).toContain('Farmacia Kamomil');
    });

    it("gives a shop's page, its products its menu, with beer and wine marked 18+", async () => {
        const { api } = fixture(EVENING, WITH_SHOPS);

        const result = await api.restaurant(SampleShopId.MarketFiku, DEMO_PLACE);

        const page = succeeded(result);
        const restricted = page.menu
            .allItems()
            .filter((item) => item.isAgeRestricted())
            .map((item) => item.name)
            .toArray();
        expect(page.restaurant.kind).toBe(RestaurantKind.Grocery);
        expect(restricted).toEqual(['Lager beer, 0.5 L', 'Red wine, 0.75 L']);
    });

    it('lists no shop in a food category', async () => {
        const { api } = fixture(EVENING, WITH_SHOPS);

        const result = await api.discover(DEMO_PLACE, Cuisine.Pizza);

        const discovery = succeeded(result);
        const names = namesOf(discovery);
        expect(names).not.toContain('Market Fiku');
    });

    it('offers the kinds of shop that deliver as categories, and lists one kind', async () => {
        const { api } = fixture(EVENING, WITH_SHOPS);

        const result = await api.discover(DEMO_PLACE, RestaurantKind.Pharmacy);

        const discovery = succeeded(result);
        const names = namesOf(discovery);
        expect(names).toEqual(['Farmacia Kamomil']);
        expect(discovery.shopKinds).toEqual([
            RestaurantKind.Grocery,
            RestaurantKind.Pharmacy,
            RestaurantKind.Florist,
            RestaurantKind.Electronics,
        ]);
    });

    it('offers no kind of shop where only restaurants deliver', async () => {
        const { api } = fixture();

        const result = await api.discover(DEMO_PLACE, null);

        const discovery = succeeded(result);
        expect(discovery.shopKinds).toEqual([]);
    });

    it('finds shop products in a search', async () => {
        const { api } = fixture(EVENING, WITH_SHOPS);

        const result = await api.search(DEMO_PLACE, 'apples');

        const found = succeeded(result);
        const dishes = found.dishes.map(({ item }) => item.name);
        expect(dishes).toEqual(['Apples, 1 kg bag']);
    });
});

describe("a restaurant's public reviews", () => {
    const firstPage = toCount(1);

    it('serve a page of them, newest first', async () => {
        const { api, reviews } = fixture();
        const reviewer = ReviewerName.create({ firstName: 'Demo', lastInitial: 'C' });
        const posted = await reviews.addReview({
            restaurantId: SampleRestaurantId.KodraBurgerCo,
            orderId: 'demo-order-1',
            customerId: 'demo-customer',
            reviewer,
            stars: toStars(5),
            comment: 'Hot and quick',
            postedAt: tiraneAt(19, 0),
        });

        const result = await api.reviews(SampleRestaurantId.KodraBurgerCo, firstPage);

        const page = succeeded(result);
        expect(page).toMatchObject({ items: [posted], pageNumber: 1, totalCount: 1 });
    });

    it('fail for a restaurant that does not exist', async () => {
        const { api } = fixture();
        const unknown = toRestaurantId('nowhere');

        const result = await api.reviews(unknown, firstPage);

        expect(result).toEqual({ isOk: false, code: RestaurantFailure.NotFound });
    });

    it('fail when Demo says so', async () => {
        const { api, test } = fixture();
        test.backend.failNextCall();

        const failed = await api.reviews(SampleRestaurantId.KodraBurgerCo, firstPage);

        expect(failed).toEqual({ isOk: false, code: NetworkFailure.Unavailable });
    });
});
