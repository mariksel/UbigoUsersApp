import { List } from 'immutable';

import type { FieldsOf } from '../system/classes/fields-of';
import type { RestaurantId } from '../system/ids/restaurant-id';
import type { IFavouriteDish } from './favourite-dish';

/** Whether two favourite dishes are the same dish of the same restaurant. */
const isSameDish = (first: IFavouriteDish, second: IFavouriteDish): boolean =>
    first.restaurantId === second.restaurantId && first.dishId === second.dishId;

/**
 * The restaurants and dishes a customer marked as favourites with a heart, for the list in the
 * profile and the row on Home (FND-76), each in the order it was marked. Favourites holds the IDs
 * only; Restaurants shows what they name.
 */
export class Favourites {
    /** No favourites yet. */
    static readonly none = Favourites.empty();

    /** Favourites from their fields, each restaurant and each dish at most once. */
    static create({ restaurants, dishes }: FieldsOf<Favourites>): Favourites {
        const isEachDishOnce = dishes.every(
            (dish, index) => dishes.findIndex((other) => isSameDish(dish, other)) === index,
        );
        const isEachOnce = restaurants.toSet().size === restaurants.size && isEachDishOnce;
        if (!isEachOnce) {
            throw new RangeError('A favourite restaurant or dish is listed twice.');
        }
        return new Favourites(restaurants, dishes);
    }

    /** No favourites, for {@link Favourites.none}. */
    private static empty(): Favourites {
        const restaurants = List<RestaurantId>();
        const dishes = List<IFavouriteDish>();
        return new Favourites(restaurants, dishes);
    }

    declare private readonly brand: never;

    private constructor(
        /** The favourite restaurants, in the order they were marked. */
        readonly restaurants: List<RestaurantId>,
        /** The favourite dishes, in the order they were marked. */
        readonly dishes: List<IFavouriteDish>,
    ) {
        Object.freeze(this);
    }

    /** Whether a restaurant is a favourite, so its heart is filled. */
    hasRestaurant(restaurantId: RestaurantId): boolean {
        return this.restaurants.includes(restaurantId);
    }

    /** Whether a dish is a favourite, so its heart is filled. */
    hasDish(dish: IFavouriteDish): boolean {
        return this.dishes.some((favourite) => isSameDish(favourite, dish));
    }

    /** These favourites with a restaurant marked, last; unchanged when it is one already. */
    withRestaurant(restaurantId: RestaurantId): Favourites {
        if (this.hasRestaurant(restaurantId)) {
            return this;
        }
        const restaurants = this.restaurants.push(restaurantId);
        return new Favourites(restaurants, this.dishes);
    }

    /** These favourites with a restaurant unmarked; unchanged when it is not one. */
    withoutRestaurant(restaurantId: RestaurantId): Favourites {
        const restaurants = this.restaurants.filter((id) => id !== restaurantId);
        return new Favourites(restaurants, this.dishes);
    }

    /** These favourites with a dish marked, last; unchanged when it is one already. */
    withDish(dish: IFavouriteDish): Favourites {
        if (this.hasDish(dish)) {
            return this;
        }
        const frozen = Object.freeze({ restaurantId: dish.restaurantId, dishId: dish.dishId });
        const dishes = this.dishes.push(frozen);
        return new Favourites(this.restaurants, dishes);
    }

    /** These favourites with a dish unmarked; unchanged when it is not one. */
    withoutDish(dish: IFavouriteDish): Favourites {
        const dishes = this.dishes.filter((favourite) => !isSameDish(favourite, dish));
        return new Favourites(this.restaurants, dishes);
    }
}
