import type { MenuItem } from '../../domain/restaurants/menu-item';
import type { IRestaurantListing } from './restaurant-listing';

/** A dish that matches a search, with the restaurant that has it. */
export interface IDishMatch {
    /** The restaurant that has the dish. */
    readonly listing: IRestaurantListing;
    /** The dish. */
    readonly item: MenuItem;
}

/**
 * What a search finds among the restaurants that deliver to a place (REQ-DISC-3): restaurants
 * whose name or cuisine matches, and dishes whose name matches, open restaurants first.
 */
export interface ISearchResults {
    /** The restaurants whose name or cuisine matches. */
    readonly restaurants: readonly IRestaurantListing[];
    /** The dishes whose name matches. */
    readonly dishes: readonly IDishMatch[];
}
