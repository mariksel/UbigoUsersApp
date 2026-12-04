import { List } from 'immutable';
import { describe, expect, it } from 'vitest';

import type { IDeliveryQuote } from '../../application-core/restaurants/delivery-quote';
import type { ListFilter } from '../../application-core/restaurants/list-filter';
import { ListFilterKind } from '../../application-core/restaurants/list-filter';
import { ListSort } from '../../application-core/restaurants/list-sort';
import { UNSORTED_VIEW } from '../../application-core/restaurants/list-view';
import { QuickFilter } from '../../application-core/restaurants/quick-filter';
import type { IRestaurantListing } from '../../application-core/restaurants/restaurant-listing';
import { MANUAL_CLOCK_START } from '../../application-core/system/time/manual-clock.testing';
import { DietaryTag } from '../../domain/restaurants/dietary-tag';
import { Menu } from '../../domain/restaurants/menu';
import { MenuCategory } from '../../domain/restaurants/menu-category';
import { toMenuCategoryId } from '../../domain/restaurants/menu-category-id';
import { MenuItem } from '../../domain/restaurants/menu-item';
import {
    testItem,
    testItemFields,
    testRestaurantFields,
} from '../../domain/restaurants/menu.testing';
import type { PriceLevel } from '../../domain/restaurants/numbers';
import { toAverageScore, toPriceLevel } from '../../domain/restaurants/numbers';
import { OfferSummary } from '../../domain/restaurants/offer-summary';
import { PublicRating } from '../../domain/restaurants/public-rating';
import { Restaurant } from '../../domain/restaurants/restaurant';
import { RestaurantKind } from '../../domain/restaurants/restaurant-kind';
import { toCount } from '../../domain/system/math/math';
import { toMoney } from '../../domain/system/money/numbers';
import { toMetres } from '../../domain/system/places/numbers';
import { Duration } from '../../domain/system/time/duration';
import type { IFilteredPlace } from './list-rules';
import { compareBy, inView, passesFilter, passesFilters, recommendedScore } from './list-rules';

/** What a test listing is made from. */
interface ITestListing {
    readonly id: string;
    readonly isOpen?: boolean;
    readonly average?: number | null;
    readonly minutes?: number;
    readonly feeLek?: number;
    readonly metres?: number;
    readonly priceLevel?: PriceLevel | null;
    readonly offers?: OfferSummary;
    readonly veganItems?: number;
}

/** A menu of some vegan dishes, and a plain one. */
function menuOf(veganItems: number): Menu {
    const vegan = List([DietaryTag.Vegan]);
    const tagged = Array.from({ length: veganItems }, (_unused, index): MenuItem => {
        const fields = testItemFields(`vegan-${index}`, 500);
        return MenuItem.create({ ...fields, dietaryTags: vegan });
    });
    const plain = testItem('plain', 500);
    const items = List([...tagged, plain]);
    const id = toMenuCategoryId('all');
    const category = MenuCategory.create({ id, name: 'All', items });
    const categories = List([category]);
    return Menu.create({ categories });
}

/**
 * A place for tests: open, rated 4.6, 25 minutes away, 150 ALL, 1 km, level 2, no offers, and no
 * vegan dishes.
 */
function place(fields: ITestListing): IFilteredPlace {
    const listing = testListing(fields);
    const menu = menuOf(fields.veganItems ?? 0);
    return { listing, menu };
}

/** The listing of a place for tests. */
function testListing(fields: ITestListing): IRestaurantListing {
    const base = testRestaurantFields(fields.id, fields.id);
    const priceLevel = fields.priceLevel === undefined ? base.priceLevel : fields.priceLevel;
    const kind = priceLevel === null ? RestaurantKind.Grocery : RestaurantKind.Restaurant;
    const restaurant = Restaurant.create({ ...base, kind, priceLevel });
    const average = fields.average === undefined ? 4.6 : fields.average;
    const rating =
        average === null
            ? PublicRating.create({ average: null, ratingCount: toCount(0) })
            : PublicRating.create({ average: toAverageScore(average), ratingCount: toCount(10) });
    const minutes = fields.minutes ?? 25;
    const delivery: IDeliveryQuote = {
        fee: toMoney(fields.feeLek ?? 150),
        earliest: Duration.ofMinutes(minutes),
        latest: Duration.ofMinutes(minutes + 10),
        distance: toMetres(fields.metres ?? 1000),
    };
    const openness =
        fields.isOpen === false
            ? { isOpen: false as const, opensAt: MANUAL_CLOCK_START }
            : { isOpen: true as const, closesAt: MANUAL_CLOCK_START };
    const offers = fields.offers ?? OfferSummary.none;
    return { restaurant, openness, rating, delivery, offers };
}

const quick = (filter: QuickFilter): ListFilter => ({ kind: ListFilterKind.Quick, quick: filter });
const level = (first: number, ...others: readonly number[]): ListFilter => ({
    kind: ListFilterKind.PriceLevel,
    priceLevels: [toPriceLevel(first), ...others.map(toPriceLevel)],
});
const idsOf = (places: readonly IFilteredPlace[]): readonly string[] =>
    places.map(({ listing }) => listing.restaurant.id);
const VEGAN: ListFilter = { kind: ListFilterKind.Dietary, option: DietaryTag.Vegan };

const ALL_OFFERS = OfferSummary.create({
    hasOffers: true,
    hasFreeDelivery: true,
    hasMemberDeals: true,
});

describe('the quick filters', () => {
    it.each<[string, ListFilter, ITestListing, boolean]>([
        ['open now: an open place', quick(QuickFilter.OpenNow), { id: 'a' }, true],
        [
            'open now: a closed place',
            quick(QuickFilter.OpenNow),
            { id: 'a', isOpen: false },
            false,
        ],
        [
            'free delivery: with',
            quick(QuickFilter.FreeDelivery),
            { id: 'a', offers: ALL_OFFERS },
            true,
        ],
        ['free delivery: without', quick(QuickFilter.FreeDelivery), { id: 'a' }, false],
        ['has offers: with', quick(QuickFilter.HasOffers), { id: 'a', offers: ALL_OFFERS }, true],
        ['has offers: without', quick(QuickFilter.HasOffers), { id: 'a' }, false],
        [
            'member deals: with',
            quick(QuickFilter.MemberDeals),
            { id: 'a', offers: ALL_OFFERS },
            true,
        ],
        ['member deals: without', quick(QuickFilter.MemberDeals), { id: 'a' }, false],
        [
            'rating 4.5 and above: 4.5',
            quick(QuickFilter.TopRated),
            { id: 'a', average: 4.5 },
            true,
        ],
        [
            'rating 4.5 and above: 4.4',
            quick(QuickFilter.TopRated),
            { id: 'a', average: 4.4 },
            false,
        ],
        [
            'rating 4.5 and above: unrated',
            quick(QuickFilter.TopRated),
            { id: 'a', average: null },
            false,
        ],
        ['price level 2: level 2', level(2), { id: 'a' }, true],
        ['price level 3: level 2', level(3), { id: 'a' }, false],
        ['price level 1: a shop with none', level(1), { id: 'a', priceLevel: null }, false],
        ['price levels 1 or 2: level 2 (U218)', level(1, 2), { id: 'a' }, true],
        ['price levels 1 or 3: level 2 (U218)', level(1, 3), { id: 'a' }, false],
        [
            'every price level: a shop, with none (U219)',
            level(1, 2, 3),
            { id: 'a', priceLevel: null },
            false,
        ],
    ])('pass %s: %s', (_case, filter, fields, isExpected) => {
        const tested = place(fields);

        const isPassed = passesFilter(tested, filter, false);

        expect(isPassed).toBe(isExpected);
    });

    it.each<[string, ListFilter, ITestListing, boolean]>([
        ['under 30 minutes: 25 to 35', quick(QuickFilter.UnderThirtyMinutes), { id: 'a' }, true],
        [
            'under 30 minutes: 29 to 39',
            quick(QuickFilter.UnderThirtyMinutes),
            { id: 'a', minutes: 29 },
            true,
        ],
        [
            'under 30 minutes: 30 to 40',
            quick(QuickFilter.UnderThirtyMinutes),
            { id: 'a', minutes: 30 },
            false,
        ],
        ['vegan: 3 vegan dishes', VEGAN, { id: 'a', veganItems: 3 }, true],
        ['vegan: 2 vegan dishes', VEGAN, { id: 'a', veganItems: 2 }, false],
    ])('pass %s: %s', (_case, filter, fields, isExpected) => {
        const tested = place(fields);

        const isPassed = passesFilter(tested, filter, false);

        expect(isPassed).toBe(isExpected);
    });

    it('pass every place for free delivery for a member, free through the membership', () => {
        const tested = place({ id: 'a' });
        const freeDelivery = quick(QuickFilter.FreeDelivery);

        const isPassedForMember = passesFilter(tested, freeDelivery, true);
        const isPassedForOthers = passesFilter(tested, freeDelivery, false);

        expect(isPassedForMember).toBe(true);
        expect(isPassedForOthers).toBe(false);
    });

    it('pass every listing with no filter', () => {
        const closed = place({ id: 'a', isOpen: false });

        const isPassed = passesFilters(closed, [], false);

        expect(isPassed).toBe(true);
    });

    it.each<[string, ITestListing, boolean]>([
        ['an open place at level 2', { id: 'a' }, true],
        ['a closed place at level 2', { id: 'a', isOpen: false }, false],
        ['an open place at level 3', { id: 'a', priceLevel: toPriceLevel(3) }, false],
    ])('turned on together pass only places matching all: %s, %s', (_case, fields, isExpected) => {
        const tested = place(fields);
        const openNow = quick(QuickFilter.OpenNow);
        const levelTwo = level(2);

        const isPassed = passesFilters(tested, [openNow, levelTwo], false);

        expect(isPassed).toBe(isExpected);
    });
});

describe('the sorts', () => {
    const slow = place({ id: 'slow', minutes: 40, average: 4.9, feeLek: 100, metres: 3000 });
    const quickest = place({ id: 'quick', minutes: 15, average: 4.2, feeLek: 250, metres: 500 });
    const unrated = place({ id: 'new', minutes: 25, average: null, feeLek: 150, metres: 1500 });
    const listings = [slow, quickest, unrated];

    it.each<[ListSort, readonly string[]]>([
        [ListSort.DeliveryTime, ['quick', 'new', 'slow']],
        [ListSort.Rating, ['slow', 'quick', 'new']],
        [ListSort.DeliveryFee, ['slow', 'new', 'quick']],
        [ListSort.Distance, ['quick', 'new', 'slow']],
    ])('by %s list %j', (sort, expected) => {
        const view = { sort, filters: [] };

        const sorted = inView(listings, view, false);

        const ids = idsOf(sorted);
        expect(ids).toEqual(expected);
    });

    it('keep the order they came in for places they rank the same', () => {
        const first = place({ id: 'first', isOpen: true });
        const second = place({ id: 'second', isOpen: false });
        const view = { sort: ListSort.DeliveryFee, filters: [] };

        const sorted = inView([first, second], view, false);

        const ids = idsOf(sorted);
        expect(ids).toEqual(['first', 'second']);
    });

    it('rank the same delivery times by their latest arrival', () => {
        const { listing: first } = place({ id: 'a' });
        const wider: IRestaurantListing = {
            ...first,
            delivery: { ...first.delivery, latest: Duration.ofMinutes(30) },
        };

        const compared = compareBy(ListSort.DeliveryTime, first, wider);

        expect(compared).toBeGreaterThan(0);
    });

    it('rank two unrated places the same', () => {
        const compared = compareBy(ListSort.Rating, unrated.listing, unrated.listing);

        expect(compared).toBe(0);
    });
});

describe('the recommended order', () => {
    const view = { sort: ListSort.Recommended, filters: [] };

    it.each<[string, ITestListing, number]>([
        ['4.6 stars 1 km away', { id: 'a', average: 4.6, metres: 1000 }, 4.1],
        ['5.0 stars next door', { id: 'a', average: 5, metres: 0 }, 5],
        ['an unrated place 2 km away, as 4.0 stars', { id: 'a', average: null, metres: 2000 }, 3],
        ['4.2 stars 500 m away', { id: 'a', average: 4.2, metres: 500 }, 3.95],
    ])('scores %s at %d', (_case, fields, expected) => {
        const listing = testListing(fields);

        const score = recommendedScore(listing);

        expect(score).toBeCloseTo(expected);
    });

    it('lists open places first, then by stars less 0.5 for each kilometre away', () => {
        const listings = [
            place({ id: 'closed-top', isOpen: false, average: 5, metres: 0 }),
            place({ id: 'far-top', average: 4.9, metres: 3000 }),
            place({ id: 'near-good', average: 4.2, metres: 500 }),
            place({ id: 'unrated-near', average: null, metres: 0 }),
        ];

        const sorted = inView(listings, view, false);

        const ids = idsOf(sorted);
        expect(ids).toEqual(['unrated-near', 'near-good', 'far-top', 'closed-top']);
    });

    it('keeps closed places, and open places scored the same, in the order they came in', () => {
        const listings = [
            place({ id: 'closed-low', isOpen: false, average: 3, metres: 3000 }),
            place({ id: 'open-a', average: 4.5, metres: 1000 }),
            place({ id: 'closed-high', isOpen: false, average: 5, metres: 0 }),
            place({ id: 'open-b', average: 4, metres: 0 }),
        ];

        const sorted = inView(listings, view, false);

        const ids = idsOf(sorted);
        expect(ids).toEqual(['open-a', 'open-b', 'closed-low', 'closed-high']);
    });

    it('does not move a place for its offers', () => {
        const listings = [
            place({ id: 'offers', average: 4, metres: 1000, offers: ALL_OFFERS }),
            place({ id: 'plain', average: 4.5, metres: 1000 }),
        ];

        const sorted = inView(listings, view, false);

        const ids = idsOf(sorted);
        expect(ids).toEqual(['plain', 'offers']);
    });
});

describe('a view of a list', () => {
    it('keeps discovery’s order and every place with no sort or filter', () => {
        const listings = [place({ id: 'b' }), place({ id: 'a' })];

        const shown = inView(listings, UNSORTED_VIEW, false);

        const ids = idsOf(shown);
        expect(ids).toEqual(['b', 'a']);
    });

    it('filters, then sorts what passes', () => {
        const listings = [
            place({ id: 'far', metres: 2000 }),
            place({ id: 'closed', isOpen: false, metres: 100 }),
            place({ id: 'near', metres: 500 }),
        ];
        const openNow = quick(QuickFilter.OpenNow);
        const view = { sort: ListSort.Distance, filters: [openNow] };

        const shown = inView(listings, view, false);

        const ids = idsOf(shown);
        expect(ids).toEqual(['near', 'far']);
    });
});

describe('a filter or sort no rule knows', () => {
    it('is refused, as only the decided ones exist', () => {
        const tested = place({ id: 'a' });
        const filter = { kind: ListFilterKind.Quick, quick: 'nearby' as QuickFilter };
        const kind = { kind: 'allergen' } as unknown as ListFilter;
        const sort = 'popular' as ListSort;

        const filtering = (): boolean => passesFilter(tested, filter, false);
        const filteringKind = (): boolean => passesFilter(tested, kind, false);
        const sorting = (): number => compareBy(sort, tested.listing, tested.listing);

        expect(filtering).toThrow();
        expect(filteringKind).toThrow();
        expect(sorting).toThrow();
    });
});
