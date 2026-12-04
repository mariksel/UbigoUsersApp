import type { RestaurantId } from '../../system/ids/restaurant-id';
import type { Money } from '../../system/money/numbers';

/**
 * The surcharge for one extra restaurant or shop in a delivery (FND-58, FND-86): what the
 * delivery fee adds for its stop.
 */
export interface IStopSurcharge {
    /** The extra restaurant or shop. */
    readonly restaurantId: RestaurantId;
    /** What its stop adds to the delivery fee. */
    readonly amount: Money;
}
