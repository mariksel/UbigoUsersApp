import type { Cuisine } from '../restaurants/cuisine';
import type { City } from '../system/albania/city';
import type { RestaurantId } from '../system/ids/restaurant-id';
import type { Money } from '../system/money/numbers';

/** Where an order is from, as a promotion's scope reads it (FND-71). */
export interface IPromotionPlace {
    /** The restaurant or shop the order is from. */
    readonly restaurantId: RestaurantId;
    /**
     * Its food category: its main cuisine, as the home screen filters by (FND-100, U190); null
     * for a shop with none.
     */
    readonly foodCategory: Cuisine | null;
    /** The city it is in. */
    readonly city: City;
}

/** An order, as the promotions it might get read it: where it is from, its food, its customer. */
export interface IPromotionOrder extends IPromotionPlace {
    /** The order's food total, which a minimum food total is checked against. */
    readonly foodTotal: Money;
    /** Whether the customer is a member now, for member-only deals (FND-78). */
    readonly isMember: boolean;
    /** Whether the customer is new, for the first-order offer and new-customer codes. */
    readonly isNewCustomer: boolean;
}
