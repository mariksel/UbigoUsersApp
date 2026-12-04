import type { Restaurant } from '../restaurants/restaurant';
import type { IPromotionPlace } from './promotion-order';

/**
 * Where a restaurant or shop is, as a promotion's scope reads it (FND-71): its food category is
 * its main cuisine (FND-100, U190), and a shop has none, so a deal limited to certain categories
 * never applies to a shop.
 */
export function promotionPlaceOf(restaurant: Restaurant): IPromotionPlace {
    const category = restaurant.isShop() ? undefined : restaurant.foodCategory();
    const place: IPromotionPlace = {
        restaurantId: restaurant.id,
        foodCategory: category ?? null,
        city: restaurant.city,
    };
    return Object.freeze(place);
}
