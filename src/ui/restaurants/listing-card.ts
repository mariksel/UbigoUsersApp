import type { IDeliveryQuote } from '../../application-core/restaurants/delivery-quote';
import type { IRestaurantListing } from '../../application-core/restaurants/restaurant-listing';
import type { Cuisine } from '../../domain/restaurants/cuisine';
import type { Restaurant } from '../../domain/restaurants/restaurant';
import type { Duration } from '../../domain/system/time/duration';
import type { Instant } from '../../domain/system/time/instant';
import type { IRestaurantCard } from '../system/components/restaurant-card/restaurant-card-view';
import { TEXT } from '../system/text/text';
import { illustrationArt } from './food-art-keys';
import { nextOpening } from './opening-line';

const MS_PER_MINUTE = 60_000;

/** A restaurant card with what the list needs besides: an ID to track it by, and its picture. */
export interface IListingCard {
    readonly id: string;
    /** The picture's key. */
    readonly art: string;
    readonly card: IRestaurantCard;
}

/** The link to a restaurant's page: `/restaurants/pizzeria-vesa`. */
export const restaurantLink = (restaurantId: string): string =>
    `/restaurants/${encodeURIComponent(restaurantId)}`;

/** A length of time in whole minutes, as the delivery time shows it. */
export const wholeMinutes = (duration: Duration): number =>
    Math.round(duration.milliseconds / MS_PER_MINUTE);

/** A cuisine's label from the catalogue. */
export const cuisineLabel = (cuisine: Cuisine): string => TEXT.restaurants.cuisines[cuisine];

/** A restaurant's cuisines on one line: `Pizza · Italian`. */
export function cuisineLine(restaurant: Restaurant): string {
    const labels = restaurant.cuisines.map(cuisineLabel).toArray();
    return labels.join(TEXT.restaurants.separator);
}

/** The delivery time's range in minutes, from the backend's quote. */
export const deliveryMinutes = (delivery: IDeliveryQuote): readonly [number, number] => [
    wholeMinutes(delivery.earliest),
    wholeMinutes(delivery.latest),
];

/** A listed restaurant as its card shows it (REQ-DISC-2, REQ-DISC-5, REQ-DISC-8). */
export function listingCard(listing: IRestaurantListing, now: Instant): IListingCard {
    const { restaurant, openness, rating, delivery } = listing;
    const [from, to] = deliveryMinutes(delivery);
    const opening = openness.isOpen ? '' : nextOpening(openness.opensAt, now);
    return {
        id: restaurant.id,
        art: illustrationArt(restaurant.illustration),
        card: {
            name: restaurant.name,
            cuisine: cuisineLine(restaurant),
            rating: rating.average,
            deliveryFeeLek: delivery.fee,
            deliveryMinutesFrom: from,
            deliveryMinutesTo: to,
            isClosed: !openness.isOpen,
            nextOpening: opening,
            link: restaurantLink(restaurant.id),
        },
    };
}
