import type { IDiscovery } from '../../application-core/restaurants/discovery';
import type { Cuisine } from '../../domain/restaurants/cuisine';
import type { Instant } from '../../domain/system/time/instant';
import type { ICurrentDeliveryPlace } from './delivery-place';
import { TEXT } from '../system/text/text';
import { ALL_CATEGORIES_ART, categoryArt } from './food-art-keys';
import { cuisineLabel, listingCard } from './listing-card';
import type { IListingCard } from './listing-card';

/** How many restaurants the "Quick to your door" row shows. */
const QUICK_COUNT = 4;

/** A food category tile: `null` is the "All" tile. */
export interface ICategoryTile {
    readonly category: Cuisine | null;
    readonly label: string;
    readonly art: string;
    readonly isSelected: boolean;
}

/** What Home shows of the restaurants that deliver to the current address. */
export interface IHomeView {
    readonly categories: readonly ICategoryTile[];
    /** The open restaurants that deliver soonest, quickest first. */
    readonly quick: readonly IListingCard[];
    /** Every restaurant listed, open ones first, as the backend orders them. */
    readonly all: readonly IListingCard[];
    /** `7 deliver to you`. */
    readonly count: string;
    /** Whether no restaurant delivers to the address (REQ-DISC-6). */
    readonly isEmpty: boolean;
}

/** The category tiles: "All", then each category with a restaurant that delivers there. */
export function categoryTiles(
    categories: readonly Cuisine[],
    selected: Cuisine | null,
): readonly ICategoryTile[] {
    const all: ICategoryTile = {
        category: null,
        label: TEXT.restaurants.home.allCategories,
        art: ALL_CATEGORIES_ART,
        isSelected: selected === null,
    };
    const tiles = categories.map((category): ICategoryTile => ({
        category,
        label: cuisineLabel(category),
        art: categoryArt(category),
        isSelected: category === selected,
    }));
    return [all, ...tiles];
}

const byDeliveryTime = (first: IListingCard, second: IListingCard): number =>
    first.card.deliveryMinutesFrom - second.card.deliveryMinutesFrom;

/** Home's view of discovery, in the category chosen. */
export function homeView(
    discovery: IDiscovery,
    selected: Cuisine | null,
    now: Instant,
): IHomeView {
    const all = discovery.restaurants.map((listing) => listingCard(listing, now));
    const open = all.filter((listing) => !listing.card.isClosed);
    const quick = open.toSorted(byDeliveryTime).slice(0, QUICK_COUNT);
    return {
        categories: categoryTiles(discovery.categories, selected),
        quick,
        all,
        count: TEXT.restaurants.home.deliverCount(all.length),
        isEmpty: all.length === 0,
    };
}

/** How Home's header shows the current address, and what a screen reader hears for it. */
export interface IAddressHeader {
    readonly line: string;
    readonly label: string;
}

/** The current address in Home's header, or the prompt to set one. */
export function addressHeader(place: ICurrentDeliveryPlace | null): IAddressHeader {
    if (place === null) {
        return { line: TEXT.restaurants.home.setAddress, label: TEXT.restaurants.home.setAddress };
    }
    return { line: place.line, label: TEXT.restaurants.home.changeAddress(place.line) };
}
