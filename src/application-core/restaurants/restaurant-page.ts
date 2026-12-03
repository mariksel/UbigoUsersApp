import type { Menu } from '../../domain/restaurants/menu';
import type { PublicRating } from '../../domain/restaurants/public-rating';
import type { Restaurant } from '../../domain/restaurants/restaurant';
import type { IDeliveryQuote } from './delivery-quote';
import type { Openness } from './openness';

/**
 * A restaurant's page (REQ-MENU-1 to REQ-MENU-7): the restaurant, whether it is open, its public
 * rating, its delivery fee and time to the place, and its menu.
 */
export interface IRestaurantPage {
    /** The restaurant. */
    readonly restaurant: Restaurant;
    /** Whether it is open now, and when that changes. A closed restaurant's menu is read-only. */
    readonly openness: Openness;
    /** Its public rating (FND-37). */
    readonly rating: PublicRating;
    /** Its delivery fee and time to the place; `null` when it does not deliver there. */
    readonly delivery: IDeliveryQuote | null;
    /** Its menu, by category, at the current prices. */
    readonly menu: Menu;
}
