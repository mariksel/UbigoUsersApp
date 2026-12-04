import type { Cuisine } from '../../domain/restaurants/cuisine';
import type { MenuItem } from '../../domain/restaurants/menu-item';
import type { RestaurantKind } from '../../domain/restaurants/restaurant-kind';
import type { RestaurantId } from '../../domain/system/ids/restaurant-id';
import type { Count } from '../../domain/system/math/math';
import type { NetworkFailure } from '../../domain/system/results/network-failure';
import type { Result } from '../../domain/system/results/result';
import type { IDeliveryPlace } from './delivery-place';
import type { IDiscovery } from './discovery';
import type { IListView } from './list-view';
import type { RestaurantFailure } from './restaurant-failure';
import type { IRestaurantPage } from './restaurant-page';
import type { IReviewPage } from './review-page';
import type { ISearchResults } from './search-results';
import type { SuggestionScreen } from './suggestion-screen';

/**
 * The backend's restaurant discovery, search, restaurant page and menu, with each restaurant's
 * public rating and reviews (docs/design/modules/restaurants.md). The backend works out which
 * restaurants deliver to a place, the fee and time, whether each is open, and its rating; the app
 * shows what it returns. The fake is `FakeRestaurantsApi`; the HTTP adapter comes in I04.
 * Browsing needs no sign-in (FND-14).
 */
export abstract class RestaurantsApi {
    /**
     * The restaurants and shops that deliver to a place, all of them, those of one food category
     * (REQ-DISC-1, REQ-DISC-4) or the shops of one kind (FND-100), sorted and filtered as the
     * view says (FND-83); without a view, in discovery's own order and unfiltered. The categories
     * and shop kinds offered do not depend on the view.
     */
    abstract discover(
        place: IDeliveryPlace,
        category: Cuisine | RestaurantKind | null,
        view?: IListView,
    ): Promise<Result<IDiscovery, NetworkFailure>>;

    /**
     * Restaurants and dishes that deliver to a place and match the text, ignoring case and
     * accents (REQ-DISC-3), sorted and filtered as the view says: a dish is found only when its
     * restaurant passes the filter, and dishes follow their restaurants' order. Blank text finds
     * nothing.
     */
    abstract search(
        place: IDeliveryPlace,
        text: string,
        view?: IListView,
    ): Promise<Result<ISearchResults, NetworkFailure>>;

    /**
     * A restaurant's page with its menu, and its delivery to a place when one is given; its
     * delivery is `null` without a place, or when it does not deliver there.
     */
    abstract restaurant(
        restaurantId: RestaurantId,
        place: IDeliveryPlace | null,
    ): Promise<Result<IRestaurantPage, RestaurantFailure | NetworkFailure>>;

    /**
     * One page of a restaurant's public reviews, newest first, 10 at a time, each with the food
     * stars the customer gave that restaurant (FND-85, FND-100); a page after the last is empty.
     */
    abstract reviews(
        restaurantId: RestaurantId,
        pageNumber: Count,
    ): Promise<Result<IReviewPage, RestaurantFailure | NetworkFailure>>;

    /**
     * Ubigo's own products suggested on a screen to add to an order delivered to a place: the
     * cart, checkout or tracking (FND-97). Only products a warehouse in range has in stock are
     * suggested, in the store's order; none where no warehouse is in range (U204).
     */
    abstract ubigoSuggestions(
        place: IDeliveryPlace,
        screen: SuggestionScreen,
    ): Promise<Result<readonly MenuItem[], NetworkFailure>>;
}
