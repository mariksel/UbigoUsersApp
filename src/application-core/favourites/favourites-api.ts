import type { IFavouriteDish } from '../../domain/favourites/favourite-dish';
import type { Favourites } from '../../domain/favourites/favourites';
import type { RestaurantId } from '../../domain/system/ids/restaurant-id';
import type { NetworkFailure } from '../../domain/system/results/network-failure';
import type { Result } from '../../domain/system/results/result';
import type { AccountFailure } from '../account/account-failure';

/** Why the favourites could not be read or changed: no one is signed in, or no network. */
export type FavouritesFailure = typeof AccountFailure.SessionEnded | NetworkFailure;

/**
 * The backend's favourites of the signed-in customer (docs/design/modules/favourites.md): the
 * restaurants and dishes they marked with a heart, for the list in the profile and the row on
 * Home (FND-76). Marking a favourite again, or unmarking one that is not, changes nothing and
 * succeeds. Each call answers with the favourites as they are after it. The fake is
 * `FakeFavouritesApi`; the HTTP adapter comes in I04.
 */
export abstract class FavouritesApi {
    /** The signed-in customer's favourites. */
    abstract favourites(): Promise<Result<Favourites, FavouritesFailure>>;

    /** Marks a restaurant as a favourite. */
    abstract markRestaurant(
        restaurantId: RestaurantId,
    ): Promise<Result<Favourites, FavouritesFailure>>;

    /** Unmarks a favourite restaurant. */
    abstract unmarkRestaurant(
        restaurantId: RestaurantId,
    ): Promise<Result<Favourites, FavouritesFailure>>;

    /** Marks a dish as a favourite. */
    abstract markDish(dish: IFavouriteDish): Promise<Result<Favourites, FavouritesFailure>>;

    /** Unmarks a favourite dish. */
    abstract unmarkDish(dish: IFavouriteDish): Promise<Result<Favourites, FavouritesFailure>>;
}
