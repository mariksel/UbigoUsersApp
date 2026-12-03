import type { IDeliveryPlace } from '../../application-core/restaurants/delivery-place';
import type { IDiscovery } from '../../application-core/restaurants/discovery';
import { RestaurantFailure } from '../../application-core/restaurants/restaurant-failure';
import type { IRestaurantListing } from '../../application-core/restaurants/restaurant-listing';
import type { IRestaurantPage } from '../../application-core/restaurants/restaurant-page';
import { RestaurantsApi } from '../../application-core/restaurants/restaurants-api';
import type {
    IDishMatch,
    ISearchResults,
} from '../../application-core/restaurants/search-results';
import type { Clock } from '../../application-core/system/time/clock';
import type { Cuisine } from '../../domain/restaurants/cuisine';
import { FOOD_CATEGORIES } from '../../domain/restaurants/cuisine';
import { PublicRating } from '../../domain/restaurants/public-rating';
import { RatingTally } from '../../domain/restaurants/rating-tally';
import type { RestaurantId } from '../../domain/system/ids/restaurant-id';
import type { NetworkFailure } from '../../domain/system/results/network-failure';
import type { Result } from '../../domain/system/results/result';
import { fail, succeed } from '../../domain/system/results/result';
import type { Instant } from '../../domain/system/time/instant';
import type { IndexedDbFakeBackendData } from '../system/fake-backend/indexed-db-fake-backend-data';
import { deliveryQuote } from './delivery-rules';
import type { FakeRatingTallies } from './fake-rating-tallies';
import { byOpenFirst, opennessAt } from './openness-rules';
import type { ISampleRestaurant } from './sample-restaurants';
import { SAMPLE_RESTAURANTS, sampleRestaurant } from './sample-restaurants';
import { isMatch, searchable } from './search-rules';

/** A listing with the sample restaurant it is for. */
interface ISampleListing {
    readonly sample: ISampleRestaurant;
    readonly listing: IRestaurantListing;
}

/** A sample restaurant's public rating: its seeded ratings and the new scores together. */
function ratingOf(
    sample: ISampleRestaurant,
    tallies: ReadonlyMap<RestaurantId, RatingTally>,
): PublicRating {
    const added = tallies.get(sample.restaurant.id) ?? RatingTally.none;
    const tally = sample.seededRating.plus(added);
    return PublicRating.of(tally);
}

/** The sample restaurants that deliver to a place, as listed at a moment, open ones first. */
function listingsFor(
    place: IDeliveryPlace,
    now: Instant,
    tallies: ReadonlyMap<RestaurantId, RatingTally>,
): readonly ISampleListing[] {
    const listings = SAMPLE_RESTAURANTS.flatMap((sample): ISampleListing[] => {
        const delivery = deliveryQuote(sample, place);
        if (delivery === undefined) {
            return [];
        }
        const listing: IRestaurantListing = {
            restaurant: sample.restaurant,
            openness: opennessAt(sample.restaurant, now),
            rating: ratingOf(sample, tallies),
            delivery,
        };
        return [{ sample, listing: Object.freeze(listing) }];
    });
    return listings.toSorted((first, second) =>
        byOpenFirst(first.listing.openness, second.listing.openness),
    );
}

/** The food categories of some listings, in the home screen's order. */
function categoriesOf(listings: readonly ISampleListing[]): readonly Cuisine[] {
    const cuisines = listings.flatMap(({ listing }) => listing.restaurant.cuisines.toArray());
    const offered = new Set(cuisines);
    return FOOD_CATEGORIES.filter((category) => offered.has(category));
}

/** Whether a restaurant's name or one of its cuisines matches searched text. */
function isRestaurantMatch({ listing }: ISampleListing, searched: string): boolean {
    const { restaurant } = listing;
    const names = [restaurant.name, ...restaurant.cuisines];
    return names.some((name) => isMatch(name, searched));
}

/** The dishes of a listing whose names match searched text. */
function dishMatches({ sample, listing }: ISampleListing, searched: string): IDishMatch[] {
    const items = sample.menu.allItems().filter((item) => isMatch(item.name, searched));
    return items.map((item): IDishMatch => Object.freeze({ listing, item })).toArray();
}

/**
 * The fake of the backend's restaurants (docs/design/modules/restaurants.md): the mockups'
 * restaurants from sample data in the code, open or closed on the simulated clock, the fee and
 * time worked out from the straight-line distance, and each public rating from the seeded ratings
 * and the new food scores in the fake backend. Every call first asks the fake backend whether it
 * should fail.
 */
export class FakeRestaurantsApi extends RestaurantsApi {
    constructor(
        private readonly backend: IndexedDbFakeBackendData,
        private readonly clock: Clock,
        private readonly tallies: FakeRatingTallies,
    ) {
        super();
    }

    async discover(
        place: IDeliveryPlace,
        category: Cuisine | null,
    ): Promise<Result<IDiscovery, NetworkFailure>> {
        const failure = this.backend.takeNetworkFailure();
        if (failure !== undefined) {
            return failure;
        }
        const listings = await this.listingsFor(place);
        const inCategory = listings.filter(
            ({ listing }) => category === null || listing.restaurant.cuisines.includes(category),
        );
        const discovery: IDiscovery = {
            restaurants: inCategory.map(({ listing }) => listing),
            categories: categoriesOf(listings),
        };
        return succeed(discovery);
    }

    async search(
        place: IDeliveryPlace,
        text: string,
    ): Promise<Result<ISearchResults, NetworkFailure>> {
        const failure = this.backend.takeNetworkFailure();
        if (failure !== undefined) {
            return failure;
        }
        const searched = searchable(text);
        const listings = await this.listingsFor(place);
        const results: ISearchResults = {
            restaurants: listings
                .filter((listing) => isRestaurantMatch(listing, searched))
                .map(({ listing }) => listing),
            dishes: listings.flatMap((listing) => dishMatches(listing, searched)),
        };
        return succeed(results);
    }

    async restaurant(
        restaurantId: RestaurantId,
        place: IDeliveryPlace | null,
    ): Promise<Result<IRestaurantPage, RestaurantFailure | NetworkFailure>> {
        const failure = this.backend.takeNetworkFailure();
        if (failure !== undefined) {
            return failure;
        }
        const sample = sampleRestaurant(restaurantId);
        if (sample === undefined) {
            return fail(RestaurantFailure.NotFound);
        }
        const added = await this.tallies.tallyOf(restaurantId);
        const tally = sample.seededRating.plus(added);
        const now = this.clock.now();
        const delivery = place === null ? undefined : deliveryQuote(sample, place);
        const page: IRestaurantPage = {
            restaurant: sample.restaurant,
            openness: opennessAt(sample.restaurant, now),
            rating: PublicRating.of(tally),
            delivery: delivery ?? null,
            menu: sample.menu,
        };
        return succeed(page);
    }

    private async listingsFor(place: IDeliveryPlace): Promise<readonly ISampleListing[]> {
        const tallies = await this.tallies.allTallies();
        const now = this.clock.now();
        return listingsFor(place, now, tallies);
    }
}
