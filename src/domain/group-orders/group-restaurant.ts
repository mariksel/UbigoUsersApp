import type { RestaurantId } from '../system/ids/restaurant-id';
import type { GeoPoint } from '../system/places/geo-point';

/** A restaurant or shop a group order holds items from, with where it is, for the 2 km rule. */
export interface IGroupRestaurant {
    /** The restaurant. */
    readonly restaurantId: RestaurantId;
    /** Its name, as the shared cart shows it. */
    readonly name: string;
    /** Where it is. */
    readonly position: GeoPoint;
}
