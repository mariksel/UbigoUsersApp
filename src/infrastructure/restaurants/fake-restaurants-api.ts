import { List } from 'immutable';

import type { IDeliveryPlace } from '../../application-core/restaurants/delivery-place';
import type { IDiscovery } from '../../application-core/restaurants/discovery';
import type { IListView } from '../../application-core/restaurants/list-view';
import { UNSORTED_VIEW } from '../../application-core/restaurants/list-view';
import { RestaurantFailure } from '../../application-core/restaurants/restaurant-failure';
import type { IRestaurantListing } from '../../application-core/restaurants/restaurant-listing';
import type { IRestaurantPage } from '../../application-core/restaurants/restaurant-page';
import type { IReviewPage } from '../../application-core/restaurants/review-page';
import { RestaurantsApi } from '../../application-core/restaurants/restaurants-api';
import type {
    IDishMatch,
    ISearchResults,
} from '../../application-core/restaurants/search-results';
import type { SuggestionScreen } from '../../application-core/restaurants/suggestion-screen';
import type { Clock } from '../../application-core/system/time/clock';
import type { Cuisine } from '../../domain/restaurants/cuisine';
import type { IOfferCustomer, IPlaceOffer } from '../../domain/restaurants/place-offer';
import { offerSummaryFor } from '../../domain/restaurants/place-offer';
import type { MenuItem } from '../../domain/restaurants/menu-item';
import { FOOD_CATEGORIES } from '../../domain/restaurants/cuisine';
import { RestaurantKind } from '../../domain/restaurants/restaurant-kind';
import { PublicRating } from '../../domain/restaurants/public-rating';
import { RatingChanges } from '../../domain/restaurants/rating-changes';
import type { RestaurantId } from '../../domain/system/ids/restaurant-id';
import type { Count } from '../../domain/system/math/math';
import type { NetworkFailure } from '../../domain/system/results/network-failure';
import type { Result } from '../../domain/system/results/result';
import { fail, succeed } from '../../domain/system/results/result';
import type { Instant } from '../../domain/system/time/instant';
import type { IndexedDbFakeBackendData } from '../system/fake-backend/indexed-db-fake-backend-data';
import { deliveryQuote } from './delivery-rules';
import type { FakeOfferSummaries } from './fake-offer-summaries';
import type { FakeRatingTallies } from './fake-rating-tallies';
import type { FakeReviews } from './fake-reviews';
import type { FakeWarehouses } from './fake-warehouses';
import type { IFilteredPlace } from './list-rules';
import { inView } from './list-rules';
import type { MemberCheck } from './member-check';
import type { NewCustomerCheck } from './new-customer-check';
import { byOpenFirst, opennessAt } from './openness-rules';
import type { ISampleRestaurant } from './sample-restaurants';
import { SAMPLE_RESTAURANTS } from './sample-restaurants';
import { isMatch, searchable } from './search-rules';
import { isUbigoStore } from './ubigo-store';

/** A listing with the sample restaurant it is for, and its menu, which the filters read. */
interface ISampleListing extends IFilteredPlace {
    readonly sample: ISampleRestaurant;
}

/** What the fake backend holds, besides the sample restaurants, to list them at a moment. */
interface IListingContext {
    /** The moment of the simulated clock they are listed at. */
    readonly now: Instant;
    /** Each restaurant's food scores added and taken back, for those that have any. */
    readonly tallies: ReadonlyMap<RestaurantId, RatingChanges>;
    /** Each restaurant's current offers, for those with any. */
    readonly offers: ReadonlyMap<RestaurantId, readonly IPlaceOffer[]>;
    /** The customer the offers are summed up for. */
    readonly customer: IOfferCustomer;
}

/** A sample restaurant's public rating: its seeded ratings, with scores added or taken back. */
function ratingOf(
    sample: ISampleRestaurant,
    tallies: ReadonlyMap<RestaurantId, RatingChanges>,
): PublicRating {
    const changes = tallies.get(sample.restaurant.id) ?? RatingChanges.none;
    const tally = changes.appliedTo(sample.seededRating);
    return PublicRating.of(tally);
}

/** The sample restaurants that deliver to a place, as listed at a moment, open ones first. */
function listingsFor(
    catalogue: readonly ISampleRestaurant[],
    place: IDeliveryPlace,
    context: IListingContext,
): readonly ISampleListing[] {
    const listings = catalogue.flatMap((sample): ISampleListing[] => {
        const delivery = deliveryQuote(sample, place);
        if (delivery === undefined) {
            return [];
        }
        const { id } = sample.restaurant;
        const listing: IRestaurantListing = {
            restaurant: sample.restaurant,
            openness: opennessAt(sample.restaurant, context.now),
            rating: ratingOf(sample, context.tallies),
            delivery,
            offers: offerSummaryFor(context.offers.get(id) ?? [], context.customer),
        };
        return [{ sample, listing: Object.freeze(listing), menu: sample.menu }];
    });
    return listings.toSorted((first, second) =>
        byOpenFirst(first.listing.openness, second.listing.openness),
    );
}

/** A listing's own listing, as the view rules read it. */
const listingOf = (entry: ISampleListing): IRestaurantListing => entry.listing;

/** The food categories of some listings, in the home screen's order. */
function categoriesOf(listings: readonly ISampleListing[]): readonly Cuisine[] {
    const cuisines = listings.flatMap(({ listing }) => listing.restaurant.cuisines.toArray());
    const offered = new Set(cuisines);
    return FOOD_CATEGORIES.filter((category) => offered.has(category));
}

const SHOP_KINDS: readonly RestaurantKind[] = Object.values(RestaurantKind).filter(
    (kind) => kind !== RestaurantKind.Restaurant,
);

/** The kinds of shop among some listings, in the kinds' order. */
function shopKindsOf(listings: readonly ISampleListing[]): readonly RestaurantKind[] {
    const kinds = listings.map(({ listing }) => listing.restaurant.kind);
    const offered = new Set(kinds);
    return SHOP_KINDS.filter((kind) => offered.has(kind));
}

/** Whether a listing is in a category: a food category, or a kind of shop. */
function isInCategory(
    { listing }: ISampleListing,
    category: Cuisine | RestaurantKind | null,
): boolean {
    const { restaurant } = listing;
    if (category === null || restaurant.kind === category) {
        return true;
    }
    return restaurant.cuisines.some((cuisine) => cuisine === category);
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
 * restaurants from sample data in the code, or the catalogue it is given, such as one with the
 * sample shops; open or closed on the simulated clock, the fee and time worked out from the
 * straight-line distance, each public rating from the seeded ratings and the new food scores, and
 * each offer summary summed up for the signed-in customer from the offers the Promotions fake
 * sets (I02-E08-003), and the public reviews the Ratings fake posts, in the fake backend. Lists
 * are sorted and filtered as their view says (FND-83, FND-100), the member check telling whether
 * the customer's delivery is free through the membership, and the new-customer check whether the
 * first-order offer is theirs. Ubigo's store, when the catalogue holds it, is listed and
 * shown as the place sees it: served from the nearest warehouse in range, open around the clock,
 * its products no warehouse in range holds shown out of stock, and not listed where no warehouse
 * is in range (U197, U204). Every call first asks the fake backend whether it should fail.
 */
export class FakeRestaurantsApi extends RestaurantsApi {
    constructor(
        private readonly backend: IndexedDbFakeBackendData,
        private readonly clock: Clock,
        private readonly tallies: FakeRatingTallies,
        private readonly offers: FakeOfferSummaries,
        private readonly publicReviews: FakeReviews,
        private readonly members: MemberCheck,
        private readonly newCustomers: NewCustomerCheck,
        private readonly warehouses: FakeWarehouses,
        private readonly catalogue: readonly ISampleRestaurant[] = SAMPLE_RESTAURANTS,
    ) {
        super();
    }

    async discover(
        place: IDeliveryPlace,
        category: Cuisine | RestaurantKind | null,
        view: IListView = UNSORTED_VIEW,
    ): Promise<Result<IDiscovery, NetworkFailure>> {
        const failure = this.backend.takeNetworkFailure();
        if (failure !== undefined) {
            return failure;
        }
        const customer = await this.customer();
        const listings = await this.listingsFor(place, customer);
        const inCategory = listings.filter((listing) => isInCategory(listing, category));
        const shown = inView(inCategory, view, customer.isMember);
        const discovery: IDiscovery = {
            restaurants: shown.map(listingOf),
            categories: categoriesOf(listings),
            shopKinds: shopKindsOf(listings),
        };
        return succeed(discovery);
    }

    async search(
        place: IDeliveryPlace,
        text: string,
        view: IListView = UNSORTED_VIEW,
    ): Promise<Result<ISearchResults, NetworkFailure>> {
        const failure = this.backend.takeNetworkFailure();
        if (failure !== undefined) {
            return failure;
        }
        const searched = searchable(text);
        const customer = await this.customer();
        const listings = await this.listingsFor(place, customer);
        const shown = inView(listings, view, customer.isMember);
        const results: ISearchResults = {
            restaurants: shown
                .filter((listing) => isRestaurantMatch(listing, searched))
                .map(listingOf),
            dishes: shown.flatMap((listing) => dishMatches(listing, searched)),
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
        const found = this.catalogue.find(({ restaurant }) => restaurant.id === restaurantId);
        if (found === undefined) {
            return fail(RestaurantFailure.NotFound);
        }
        const served = place === null ? found : await this.servedAt(found, place);
        const sample = served ?? found;
        const changes = await this.tallies.tallyOf(restaurantId);
        const tally = changes.appliedTo(sample.seededRating);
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

    async reviews(
        restaurantId: RestaurantId,
        pageNumber: Count,
    ): Promise<Result<IReviewPage, RestaurantFailure | NetworkFailure>> {
        const failure = this.backend.takeNetworkFailure();
        if (failure !== undefined) {
            return failure;
        }
        const isKnown = this.catalogue.some(({ restaurant }) => restaurant.id === restaurantId);
        if (!isKnown) {
            return fail(RestaurantFailure.NotFound);
        }
        const page = await this.publicReviews.reviewsOf(restaurantId, pageNumber);
        return succeed(page);
    }

    /**
     * Every product of Ubigo's store that a warehouse in range of the place has in stock, in the
     * store's order, whatever the screen, and whether or not the catalogue lists the store: which
     * products each screen suggests is I03-E30's to settle (FND-97, U204).
     */
    async ubigoSuggestions(
        place: IDeliveryPlace,
        _screen: SuggestionScreen,
    ): Promise<Result<readonly MenuItem[], NetworkFailure>> {
        const failure = this.backend.takeNetworkFailure();
        if (failure !== undefined) {
            return failure;
        }
        const store = await this.warehouses.storeFor(place);
        const items = store?.menu.allItems().filter((item) => item.isAvailable) ?? List();
        const products = items.toArray();
        return succeed(products);
    }

    /** The signed-in customer, as their offers read them: a member or not, new or not. */
    private async customer(): Promise<IOfferCustomer> {
        const isMember = await this.members.isSignedInMember();
        const isNewCustomer = await this.newCustomers.isSignedInNewCustomer();
        return { isMember, isNewCustomer };
    }

    private async listingsFor(
        place: IDeliveryPlace,
        customer: IOfferCustomer,
    ): Promise<readonly ISampleListing[]> {
        const tallies = await this.tallies.allTallies();
        const offers = await this.offers.allOffers();
        const now = this.clock.now();
        const reads = this.catalogue.map((sample) => this.servedAt(sample, place));
        const served = await Promise.all(reads);
        const catalogue = served.filter(
            (sample): sample is ISampleRestaurant => sample !== undefined,
        );
        return listingsFor(catalogue, place, { now, tallies, offers, customer });
    }

    /**
     * A sample as a place sees it: as it is, or, for Ubigo's store, as the warehouses in range
     * serve it, `undefined` when none is (U204).
     */
    private async servedAt(
        sample: ISampleRestaurant,
        place: IDeliveryPlace,
    ): Promise<ISampleRestaurant | undefined> {
        return isUbigoStore(sample) ? this.warehouses.storeFor(place) : sample;
    }
}
