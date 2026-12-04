import type { OfferSummary } from '../../domain/restaurants/offer-summary';
import type { PublicRating } from '../../domain/restaurants/public-rating';
import type { Restaurant } from '../../domain/restaurants/restaurant';
import type { IDeliveryQuote } from './delivery-quote';
import type { Openness } from './openness';

/**
 * A restaurant that delivers to a place, as a card shows it (REQ-DISC-2, REQ-DISC-8): the
 * restaurant, whether it is open, its public rating, its delivery fee and time to the place, and
 * what its current promotions come to, for its badges (FND-72).
 */
export interface IRestaurantListing {
    /** The restaurant. */
    readonly restaurant: Restaurant;
    /** Whether it is open now, and when that changes. */
    readonly openness: Openness;
    /** Its public rating (FND-37). */
    readonly rating: PublicRating;
    /** Its delivery fee and time to the place. */
    readonly delivery: IDeliveryQuote;
    /** What its current promotions come to, for its badges and the filters (FND-72, FND-83). */
    readonly offers: OfferSummary;
}
