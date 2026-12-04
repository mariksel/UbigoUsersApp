import type { IDeliveryPlace } from '../../application-core/restaurants/delivery-place';
import type { IDeliveryQuote } from '../../application-core/restaurants/delivery-quote';
import type { IDiscovery } from '../../application-core/restaurants/discovery';
import type { Openness } from '../../application-core/restaurants/openness';
import { RestaurantFailure } from '../../application-core/restaurants/restaurant-failure';
import type { IRestaurantListing } from '../../application-core/restaurants/restaurant-listing';
import type { IRestaurantPage } from '../../application-core/restaurants/restaurant-page';
import { RestaurantsApi } from '../../application-core/restaurants/restaurants-api';
import type { ISearchResults } from '../../application-core/restaurants/search-results';
import { Clock } from '../../application-core/system/time/clock';
import { Cuisine } from '../../domain/restaurants/cuisine';
import { TEST_MENU, testRestaurant } from '../../domain/restaurants/menu.testing';
import { OfferSummary } from '../../domain/restaurants/offer-summary';
import { PublicRating } from '../../domain/restaurants/public-rating';
import type { RestaurantKind } from '../../domain/restaurants/restaurant-kind';
import { toAverageScore } from '../../domain/restaurants/numbers';
import { City } from '../../domain/system/albania/city';
import { toCount } from '../../domain/system/math/math';
import { toMoney } from '../../domain/system/money/numbers';
import { GeoPoint } from '../../domain/system/places/geo-point';
import { toMetres } from '../../domain/system/places/numbers';
import { NetworkFailure } from '../../domain/system/results/network-failure';
import { fail, succeed } from '../../domain/system/results/result';
import type { Result } from '../../domain/system/results/result';
import { Duration } from '../../domain/system/time/duration';
import { Instant } from '../../domain/system/time/instant';
import type { RestaurantId } from '../../domain/system/ids/restaurant-id';
import type { ICurrentDeliveryPlace } from './delivery-place';

/** The tests' numbers: times in UTC, the demo address, and the mockup's fee, time and rating. */
const DATA = {
    year: 2026,
    december: 11,
    day: 3,
    nextDay: 4,
    nowHour: 12,
    closesHour: 22,
    opensLaterHour: 17,
    opensTomorrowHour: 10,
    latitude: 41.32209,
    longitude: 19.81264,
    feeLek: 150,
    earliestMinutes: 25,
    rangeMinutes: 10,
    distanceMetres: 1200,
    average: 4.7,
    ratingCount: 320,
    quickMinutes: 20,
    quickestMinutes: 15,
};

function utc(day: number, hour: number): Instant {
    const milliseconds = Date.UTC(DATA.year, DATA.december, day, hour);
    return Instant.ofEpochMilliseconds(milliseconds);
}

/** 13:00 in Tirana on 3 December 2026, when the tests look. */
export const NOW = utc(DATA.day, DATA.nowHour);

/** 23:00 that day in Tirana. */
export const CLOSES_AT = utc(DATA.day, DATA.closesHour);

/** 18:00 that day in Tirana. */
export const OPENS_LATER_TODAY = utc(DATA.day, DATA.opensLaterHour);

/** 11:00 the next day in Tirana. */
export const OPENS_TOMORROW = utc(DATA.nextDay, DATA.opensTomorrowHour);

/** Open until 23:00. */
export const OPEN: Openness = { isOpen: true, closesAt: CLOSES_AT };

/** Closed until 11:00 tomorrow. */
export const CLOSED: Openness = { isOpen: false, opensAt: OPENS_TOMORROW };

/** The demo customer's address. */
export const PLACE: IDeliveryPlace = {
    position: GeoPoint.at(DATA.latitude, DATA.longitude),
    city: City.Tirana,
};

/** The demo customer's address as the route gives it. */
export const CURRENT_PLACE: ICurrentDeliveryPlace = {
    place: PLACE,
    line: 'Rruga Myslym Shyri 24, Tirana',
};

/** A delivery of 150 ALL in 25–35 minutes. */
export function testQuote(
    feeLek: number = DATA.feeLek,
    earliestMinutes: number = DATA.earliestMinutes,
): IDeliveryQuote {
    return {
        fee: toMoney(feeLek),
        earliest: Duration.ofMinutes(earliestMinutes),
        latest: Duration.ofMinutes(earliestMinutes + DATA.rangeMinutes),
        distance: toMetres(DATA.distanceMetres),
    };
}

/** A rating of 4.7 from 320 customers. */
export const RATING = PublicRating.create({
    average: toAverageScore(DATA.average),
    ratingCount: toCount(DATA.ratingCount),
});

/** A restaurant with no ratings yet. */
export const NO_RATING = PublicRating.create({ average: null, ratingCount: toCount(0) });

/** A listed restaurant, open unless told otherwise. */
export function testListing(
    id: string,
    openness: Openness = OPEN,
    earliestMinutes: number = DATA.earliestMinutes,
): IRestaurantListing {
    const restaurant = testRestaurant(id, id);
    const delivery = testQuote(DATA.feeLek, earliestMinutes);
    return { restaurant, openness, rating: RATING, delivery, offers: OfferSummary.none };
}

/** Discovery with three restaurants, one closed. */
export const DISCOVERY: IDiscovery = {
    restaurants: [
        testListing('pizzeria-vesa', OPEN, DATA.earliestMinutes),
        testListing('kodra-burger', OPEN, DATA.quickMinutes),
        testListing('kafe-drita', CLOSED, DATA.quickestMinutes),
    ],
    categories: [Cuisine.Pizza, Cuisine.Burgers],
    shopKinds: [],
};

/** Pizzeria Vesa's page with the test menu. */
export const PAGE: IRestaurantPage = {
    restaurant: testRestaurant(),
    openness: OPEN,
    rating: RATING,
    delivery: testQuote(),
    menu: TEST_MENU,
};

/** Search results: one restaurant and its dish. */
export function testResults(): ISearchResults {
    const listing = testListing('pizzeria-vesa');
    const item = TEST_MENU.allItems().first()!;
    return { restaurants: [listing], dishes: [{ listing, item }] };
}

const FOUND = testResults();
const SEARCH_RESULTS = succeed(FOUND);

/** The failures a stub can answer with. */
export const FAILURES = {
    network: fail(NetworkFailure.Unavailable),
    notFound: fail(RestaurantFailure.NotFound),
};

/** A clock stopped at {@link NOW}. */
export class StoppedClock extends Clock {
    now(): Instant {
        return NOW;
    }
}

/** A RestaurantsApi that answers with what a test sets, and records what it was asked. */
export class StubRestaurantsApi extends RestaurantsApi {
    discovery: Result<IDiscovery, NetworkFailure> = succeed(DISCOVERY);
    results: Result<ISearchResults, NetworkFailure> = SEARCH_RESULTS;
    page: Result<IRestaurantPage, RestaurantFailure | NetworkFailure> = succeed(PAGE);
    readonly categories: (Cuisine | RestaurantKind | null)[] = [];

    discover(
        _place: IDeliveryPlace,
        category: Cuisine | RestaurantKind | null,
    ): Promise<Result<IDiscovery, NetworkFailure>> {
        this.categories.push(category);
        return Promise.resolve(this.discovery);
    }

    search(
        _place: IDeliveryPlace,
        _text: string,
    ): Promise<Result<ISearchResults, NetworkFailure>> {
        return Promise.resolve(this.results);
    }

    restaurant(
        restaurantId: RestaurantId,
    ): Promise<Result<IRestaurantPage, RestaurantFailure | NetworkFailure>> {
        const isKnown = restaurantId === PAGE.restaurant.id;
        return Promise.resolve(isKnown ? this.page : FAILURES.notFound);
    }

    /** Not used by the screens yet: public reviews are shown from I03. */
    reviews(): Promise<never> {
        const error = new Error('Not used by these screens.');
        return Promise.reject(error);
    }

    /** Not used by the screens yet: Ubigo's suggestions are shown from I03. */
    ubigoSuggestions(): Promise<never> {
        const error = new Error('Not used by these screens.');
        return Promise.reject(error);
    }
}

/** What the restaurants screens need, for tests that open them by their routes. */
export const RESTAURANT_SCREEN_PROVIDERS = [
    { provide: RestaurantsApi, useFactory: (): RestaurantsApi => new StubRestaurantsApi() },
    { provide: Clock, useClass: StoppedClock },
];
