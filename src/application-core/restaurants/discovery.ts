import type { Cuisine } from '../../domain/restaurants/cuisine';
import type { RestaurantKind } from '../../domain/restaurants/restaurant-kind';
import type { IRestaurantListing } from './restaurant-listing';

/**
 * The restaurants that deliver to a place (REQ-DISC-1, REQ-DISC-5): the open ones first, then the
 * closed ones, soonest to open first. No restaurants means none delivers there (REQ-DISC-6).
 */
export interface IDiscovery {
    /** The restaurants that deliver, in the category asked for, if any; open ones first. */
    readonly restaurants: readonly IRestaurantListing[];
    /**
     * The food categories with a restaurant that delivers to the place, in the home screen's
     * order, whatever the category asked for (REQ-DISC-4).
     */
    readonly categories: readonly Cuisine[];
    /**
     * The kinds of shop with a shop that delivers to the place, in the kinds' order, whatever the
     * category asked for: they appear as categories too (FND-100).
     */
    readonly shopKinds: readonly RestaurantKind[];
}
