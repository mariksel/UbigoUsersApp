import type { ISearchResults } from '../../application-core/restaurants/search-results';
import type { Instant } from '../../domain/system/time/instant';
import { formatLek } from '../system/text/format';
import { TEXT } from '../system/text/text';
import { illustrationArt } from './food-art-keys';
import { listingCard, restaurantLink } from './listing-card';
import type { IListingCard } from './listing-card';

/** A dish a search found, leading to its restaurant's page. */
export interface IDishResult {
    /** Its restaurant's ID and its own, which together tell it apart. */
    readonly id: string;
    readonly art: string;
    readonly name: string;
    /** `At Pizzeria Vesa`. */
    readonly restaurant: string;
    readonly price: string;
    readonly link: string;
}

/** What the search screen shows for a search (REQ-DISC-3). */
export interface ISearchView {
    readonly restaurants: readonly IListingCard[];
    readonly dishes: readonly IDishResult[];
    /** Whether the search found nothing at all. */
    readonly isEmpty: boolean;
    /** `Nothing that delivers to you matches “sushi”.` */
    readonly emptyMessage: string;
}

/** The search screen's view of what the backend found for a text. */
export function searchView(results: ISearchResults, text: string, now: Instant): ISearchView {
    const restaurants = results.restaurants.map((listing) => listingCard(listing, now));
    const dishes = results.dishes.map(({ listing, item }): IDishResult => {
        const { restaurant } = listing;
        const art = item.illustration ?? restaurant.illustration;
        return {
            id: `${restaurant.id}/${item.id}`,
            art: illustrationArt(art),
            name: item.name,
            restaurant: TEXT.restaurants.search.dishAt(restaurant.name),
            price: formatLek(item.price),
            link: restaurantLink(restaurant.id),
        };
    });
    const searched = text.trim();
    return {
        restaurants,
        dishes,
        isEmpty: restaurants.length === 0 && dishes.length === 0,
        emptyMessage: TEXT.restaurants.search.noResults(searched),
    };
}
