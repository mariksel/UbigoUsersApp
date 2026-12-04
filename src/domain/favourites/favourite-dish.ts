import type { RestaurantId } from '../system/ids/restaurant-id';
import type { FavouriteDishId } from './favourite-dish-id';

/** A dish a customer marked as a favourite: the restaurant, and the dish on its menu (FND-76). */
export interface IFavouriteDish {
    /** The restaurant whose menu has the dish. */
    readonly restaurantId: RestaurantId;
    /** The dish. */
    readonly dishId: FavouriteDishId;
}
