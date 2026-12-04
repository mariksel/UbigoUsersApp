import type { IFavouriteDish } from '../../domain/favourites/favourite-dish';
import type { RestaurantId } from '../../domain/system/ids/restaurant-id';

/**
 * What the Favourites fake asks to know whether a favourite still names something: a restaurant,
 * shop or Ubigo's store, or a dish or product on its menu (U209). Favourites may not use
 * Restaurants, so the composition root answers from the Restaurants fake's catalogue, as the
 * backend would know it. It goes away with the fakes.
 */
export abstract class FavouritesCatalogue {
    /** Whether a restaurant, shop or Ubigo's store exists. */
    abstract hasRestaurant(restaurantId: RestaurantId): boolean;

    /** Whether a dish or product is still on its restaurant's menu. */
    abstract hasDish(dish: IFavouriteDish): boolean;
}
