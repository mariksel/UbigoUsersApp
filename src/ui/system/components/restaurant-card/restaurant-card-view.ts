import { formatLek } from '../../text/format';
import { TEXT } from '../../text/text';

/** What a restaurant card shows, as plain data from the screen that lists it. */
export interface IRestaurantCard {
    readonly name: string;
    /** The cuisines, already joined: `Pizza · Italian`. */
    readonly cuisine: string;
    /** The public rating (FND-37), or `null` while there are no ratings. */
    readonly rating: number | null;
    /** The delivery fee, in whole lek. */
    readonly deliveryFeeLek: number;
    readonly deliveryMinutesFrom: number;
    readonly deliveryMinutesTo: number;
    readonly isClosed: boolean;
    /** When a closed restaurant opens next, already worded: `Opens tomorrow at 08:00`. */
    readonly nextOpening: string;
    /** Where the card leads: the restaurant's page. */
    readonly link: string;
}

/** The words a card shows for its data. */
export interface IRestaurantCardView {
    readonly deliveryTime: string;
    readonly deliveryTimeLabel: string;
    readonly deliveryFee: string;
    readonly closed: string;
}

/** The card's words: its delivery time and fee, and "Closed". */
export function restaurantCardView(card: IRestaurantCard): IRestaurantCardView {
    const deliveryTime = TEXT.time.minutesRange(card.deliveryMinutesFrom, card.deliveryMinutesTo);
    const fee = formatLek(card.deliveryFeeLek);
    return {
        deliveryTime,
        deliveryTimeLabel: TEXT.restaurantCard.deliveryTimeLabel(deliveryTime),
        deliveryFee: TEXT.restaurantCard.deliveryFee(fee),
        closed: TEXT.common.closed,
    };
}
