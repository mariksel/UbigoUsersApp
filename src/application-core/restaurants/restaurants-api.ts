import type { Cuisine } from '../../domain/restaurants/cuisine';
import type { RestaurantId } from '../../domain/system/ids/restaurant-id';
import type { NetworkFailure } from '../../domain/system/results/network-failure';
import type { Result } from '../../domain/system/results/result';
import type { IDeliveryPlace } from './delivery-place';
import type { IDiscovery } from './discovery';
import type { RestaurantFailure } from './restaurant-failure';
import type { IRestaurantPage } from './restaurant-page';
import type { ISearchResults } from './search-results';

/**
 * The backend's restaurant discovery, search, restaurant page and menu, with each restaurant's
 * public rating (docs/design/modules/restaurants.md). The backend works out which restaurants
 * deliver to a place, the fee and time, whether each is open, and its rating; the app shows what
 * it returns. The fake is `FakeRestaurantsApi`; the HTTP adapter comes in I04. Browsing needs no
 * sign-in (FND-14).
 */
export abstract class RestaurantsApi {
    /**
     * The restaurants that deliver to a place, all of them or those of one food category
     * (REQ-DISC-1, REQ-DISC-4).
     */
    abstract discover(
        place: IDeliveryPlace,
        category: Cuisine | null,
    ): Promise<Result<IDiscovery, NetworkFailure>>;

    /**
     * Restaurants and dishes that deliver to a place and match the text, ignoring case and
     * accents (REQ-DISC-3). Blank text finds nothing.
     */
    abstract search(
        place: IDeliveryPlace,
        text: string,
    ): Promise<Result<ISearchResults, NetworkFailure>>;

    /**
     * A restaurant's page with its menu, and its delivery to a place when one is given; its
     * delivery is `null` without a place, or when it does not deliver there.
     */
    abstract restaurant(
        restaurantId: RestaurantId,
        place: IDeliveryPlace | null,
    ): Promise<Result<IRestaurantPage, RestaurantFailure | NetworkFailure>>;
}
