import type { ListFilter } from '../../application-core/restaurants/list-filter';
import { ListFilterKind } from '../../application-core/restaurants/list-filter';
import { ListSort } from '../../application-core/restaurants/list-sort';
import type { IListView } from '../../application-core/restaurants/list-view';
import { QuickFilter } from '../../application-core/restaurants/quick-filter';
import type { IRestaurantListing } from '../../application-core/restaurants/restaurant-listing';
import type { DietaryOption } from '../../application-core/restaurants/list-filter';
import type { Menu } from '../../domain/restaurants/menu';
import type { PriceLevel } from '../../domain/restaurants/numbers';
import type { PublicRating } from '../../domain/restaurants/public-rating';
import { Duration } from '../../domain/system/time/duration';
import { unreachable } from '../../domain/system/validation/unreachable';

/**
 * The fake backend's rules for sorting and filtering a list of restaurants (FND-83). They are the
 * backend's rules, so they stay in the fake and go away with it.
 */

/** The lowest public rating the "rating 4.5 and above" filter passes (FND-83). */
export const TOP_RATED_LEAST = 4.5;
/** The minutes the "under 30 minutes" filter's fastest delivery must be under (FND-100). */
export const QUICK_DELIVERY_MINUTES = 30;
const QUICK_DELIVERY_UNDER = Duration.ofMinutes(QUICK_DELIVERY_MINUTES);
/** The fewest tagged dishes or products a place needs to pass a dietary filter (FND-100). */
export const DIETARY_LEAST_ITEMS = 3;

/** The stars an unrated place counts as in the recommended order (FND-100, U198). */
export const RECOMMENDED_UNRATED_STARS = 4;
/** The stars the recommended order takes off for each kilometre away (FND-100, U198). */
export const RECOMMENDED_STARS_PER_KILOMETRE = 0.5;
const METRES_PER_KILOMETRE = 1000;

/** A place as the filters read it: its listing and its menu. */
export interface IFilteredPlace {
    /** Its listing. */
    readonly listing: IRestaurantListing;
    /** Its menu, of dishes or products. */
    readonly menu: Menu;
}

/** Whether a listing passes one of the quick filters, for a member or not. */
function passesQuick(listing: IRestaurantListing, quick: QuickFilter, isMember: boolean): boolean {
    switch (quick) {
        case QuickFilter.OpenNow:
            return listing.openness.isOpen;
        case QuickFilter.FreeDelivery:
            return isMember || listing.offers.hasFreeDelivery;
        case QuickFilter.UnderThirtyMinutes:
            return listing.delivery.earliest.isShorterThan(QUICK_DELIVERY_UNDER);
        case QuickFilter.HasOffers:
            return listing.offers.hasOffers;
        case QuickFilter.TopRated:
            return listing.rating.average !== null && listing.rating.average >= TOP_RATED_LEAST;
        case QuickFilter.MemberDeals:
            return listing.offers.hasMemberDeals;
        default:
            return unreachable(quick);
    }
}

/**
 * Whether a place is a restaurant whose price level is one of those picked (U218). A shop has no
 * price level, so it never passes, and with the price filter on only restaurants show (U219).
 */
function hasPriceLevel(listing: IRestaurantListing, picked: readonly PriceLevel[]): boolean {
    const { restaurant } = listing;
    const level = restaurant.priceLevel;
    return !restaurant.isShop() && level !== null && picked.includes(level);
}

/** Whether a menu has at least 3 dishes or products carrying a dietary option (FND-100). */
function hasDietaryChoice(menu: Menu, option: DietaryOption): boolean {
    const tagged = menu.allItems().filter((item) => item.dietaryTags.includes(option));
    return tagged.size >= DIETARY_LEAST_ITEMS;
}

/**
 * Whether a place passes a filter, for a member or not: a member's delivery is free through the
 * membership everywhere (FND-78, FND-100).
 */
export function passesFilter(
    place: IFilteredPlace,
    filter: ListFilter,
    isMember: boolean,
): boolean {
    const { listing, menu } = place;
    switch (filter.kind) {
        case ListFilterKind.Quick:
            return passesQuick(listing, filter.quick, isMember);
        case ListFilterKind.PriceLevel:
            return hasPriceLevel(listing, filter.priceLevels);
        case ListFilterKind.Dietary:
            return hasDietaryChoice(menu, filter.option);
        default:
            return unreachable(filter);
    }
}

/** Whether a place passes every filter (FND-100); every place passes none. */
export function passesFilters(
    place: IFilteredPlace,
    filters: readonly ListFilter[],
    isMember: boolean,
): boolean {
    return filters.every((filter) => passesFilter(place, filter, isMember));
}

/** Two ratings compared, the higher first, and a rating with no average after any with one. */
function byHigherRating(first: PublicRating, second: PublicRating): number {
    if (first.average === null || second.average === null) {
        return Number(first.average === null) - Number(second.average === null);
    }
    return second.average - first.average;
}

/** Two listings compared by the soonest delivery, then the soonest latest arrival. */
function bySoonerDelivery(first: IRestaurantListing, second: IRestaurantListing): number {
    const earliest = first.delivery.earliest.milliseconds - second.delivery.earliest.milliseconds;
    return earliest === 0
        ? first.delivery.latest.milliseconds - second.delivery.latest.milliseconds
        : earliest;
}

/**
 * A listing's score in the recommended order: its stars, an unrated place counting as 4.0, less
 * 0.5 for each kilometre of straight-line distance from the place browsed from (FND-100, U198).
 */
export function recommendedScore(listing: IRestaurantListing): number {
    const stars = listing.rating.average ?? RECOMMENDED_UNRATED_STARS;
    const kilometres = listing.delivery.distance / METRES_PER_KILOMETRE;
    return stars - RECOMMENDED_STARS_PER_KILOMETRE * kilometres;
}

/**
 * Two listings compared in the recommended order: open places first, then the open ones by the
 * higher recommended score (FND-100, U180 and U198). Closed places, and places with the same
 * score, rank the same, so they keep the order they came in; offers do not move a place.
 */
function byRecommended(first: IRestaurantListing, second: IRestaurantListing): number {
    const isFirstOpen = first.openness.isOpen;
    const isSecondOpen = second.openness.isOpen;
    if (isFirstOpen !== isSecondOpen) {
        return Number(isSecondOpen) - Number(isFirstOpen);
    }
    if (!isFirstOpen) {
        return 0;
    }
    return recommendedScore(second) - recommendedScore(first);
}

/** Two listings compared by a sort, the best first; 0 when the sort ranks them the same. */
export function compareBy(
    sort: ListSort,
    first: IRestaurantListing,
    second: IRestaurantListing,
): number {
    switch (sort) {
        case ListSort.Recommended:
            return byRecommended(first, second);
        case ListSort.DeliveryTime:
            return bySoonerDelivery(first, second);
        case ListSort.Rating:
            return byHigherRating(first.rating, second.rating);
        case ListSort.DeliveryFee:
            return first.delivery.fee - second.delivery.fee;
        case ListSort.Distance:
            return first.delivery.distance - second.delivery.distance;
        default:
            return unreachable(sort);
    }
}

/**
 * The places that pass a view's filters, for a member or not, sorted by its sort. Places the
 * sort ranks the same keep the order they came in, discovery's own: open first, then soonest to
 * open.
 */
export function inView<TEntry extends IFilteredPlace>(
    entries: readonly TEntry[],
    view: IListView,
    isMember: boolean,
): readonly TEntry[] {
    const { sort, filters } = view;
    const passing = entries.filter((entry) => passesFilters(entry, filters, isMember));
    if (sort === null) {
        return passing;
    }
    return passing.toSorted((first, second) => compareBy(sort, first.listing, second.listing));
}
