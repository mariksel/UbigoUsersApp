import type { IDeliveryQuote } from '../../application-core/restaurants/delivery-quote';
import type { IRestaurantPage } from '../../application-core/restaurants/restaurant-page';
import type { MenuItem } from '../../domain/restaurants/menu-item';
import type { Instant } from '../../domain/system/time/instant';
import type { IMenuItem } from '../system/components/menu-item-row/menu-item-view';
import { formatLek, formatScore } from '../system/text/format';
import { TEXT } from '../system/text/text';
import { illustrationArt } from './food-art-keys';
import { cuisineLine, deliveryMinutes } from './listing-card';
import { openingLine } from './opening-line';

/** A dish on the menu, as its row shows it. */
export interface IDishRow {
    readonly id: string;
    /** The picture's key, or the restaurant's when the dish has none. */
    readonly art: string;
    readonly row: IMenuItem;
    readonly isAvailable: boolean;
}

/** A menu category with its dishes, and the anchor its tab jumps to (REQ-MENU-2). */
export interface IMenuSection {
    readonly id: string;
    readonly anchor: string;
    readonly name: string;
    readonly dishes: readonly IDishRow[];
}

/** One of the three facts under the restaurant's name: rating, time, fee. */
export interface IRestaurantFact {
    readonly value: string;
    readonly caption: string;
}

/** What the restaurant page shows above and in its menu (REQ-MENU-1 to REQ-MENU-3). */
export interface IRestaurantView {
    readonly name: string;
    readonly art: string;
    /** `Pizza · Italian · Rruga e Kavajës`. */
    readonly subtitle: string;
    readonly isOpen: boolean;
    /** `Open until 23:00`, or `Closed · Opens tomorrow at 08:00`. */
    readonly opening: string;
    readonly rating: IRestaurantFact;
    /** The delivery time and fee; `null` when it does not deliver to the address. */
    readonly time: IRestaurantFact | null;
    readonly fee: IRestaurantFact | null;
    readonly sections: readonly IMenuSection[];
}

/** The anchor of a menu category's section: `menu-pizzas`. */
export const menuAnchor = (categoryId: string): string => `menu-${categoryId}`;

/** A dish's row: name, description and base price; nothing is in the cart in I02. */
export function dishRow(item: MenuItem, fallbackArt: string): IDishRow {
    return {
        id: item.id,
        art: item.illustration === null ? fallbackArt : illustrationArt(item.illustration),
        row: {
            name: item.name,
            description: item.description,
            priceLek: item.price,
            countInCart: 0,
        },
        isAvailable: item.isAvailable,
    };
}

function ratingFact(page: IRestaurantPage): IRestaurantFact {
    const { average, ratingCount } = page.rating;
    if (average === null) {
        return { value: TEXT.rating.none, caption: TEXT.restaurants.restaurant.noRatings };
    }
    const score = formatScore(average);
    return { value: score, caption: TEXT.restaurants.restaurant.ratings(ratingCount) };
}

function timeFact(delivery: IDeliveryQuote): IRestaurantFact {
    const [from, to] = deliveryMinutes(delivery);
    const range = TEXT.restaurants.restaurant.minutesRange(from, to);
    return { value: range, caption: TEXT.restaurants.restaurant.minutes };
}

function feeFact(delivery: IDeliveryQuote): IRestaurantFact {
    const fee = formatLek(delivery.fee);
    return { value: fee, caption: TEXT.restaurants.restaurant.delivery };
}

/** The restaurant page's view of what the backend returns, at a moment. */
export function restaurantView(page: IRestaurantPage, now: Instant): IRestaurantView {
    const { restaurant, delivery } = page;
    const art = illustrationArt(restaurant.illustration);
    const subtitle = [cuisineLine(restaurant), restaurant.neighbourhood].join(
        TEXT.restaurants.separator,
    );
    const sections = page.menu.categories
        .map((category): IMenuSection => ({
            id: category.id,
            anchor: menuAnchor(category.id),
            name: category.name,
            dishes: category.items.map((item) => dishRow(item, art)).toArray(),
        }))
        .toArray();
    return {
        name: restaurant.name,
        art,
        subtitle,
        isOpen: page.openness.isOpen,
        opening: openingLine(page.openness, now),
        rating: ratingFact(page),
        time: delivery === null ? null : timeFact(delivery),
        fee: delivery === null ? null : feeFact(delivery),
        sections,
    };
}
