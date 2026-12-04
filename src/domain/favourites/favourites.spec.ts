import { List } from 'immutable';
import { describe, expect, it } from 'vitest';

import { toRestaurantId } from '../system/ids/restaurant-id';
import type { IFavouriteDish } from './favourite-dish';
import { toFavouriteDishId } from './favourite-dish-id';
import { Favourites } from './favourites';

const VESA = toRestaurantId('pizzeria-vesa');
const KODRA = toRestaurantId('kodra-burger-co');
const BURGER: IFavouriteDish = {
    restaurantId: KODRA,
    dishId: toFavouriteDishId('kodra-classic-burger'),
};
const SAME_BURGER: IFavouriteDish = { ...BURGER };
const PIZZA: IFavouriteDish = { restaurantId: VESA, dishId: toFavouriteDishId('vesa-pepperoni') };
const OTHER_RESTAURANTS_BURGER: IFavouriteDish = { ...BURGER, restaurantId: VESA };

describe('favourites', () => {
    it('are none at first', () => {
        const isVesa = Favourites.none.hasRestaurant(VESA);
        const isBurger = Favourites.none.hasDish(BURGER);

        expect(Favourites.none.restaurants.size).toBe(0);
        expect(Favourites.none.dishes.size).toBe(0);
        expect(isVesa).toBe(false);
        expect(isBurger).toBe(false);
    });

    it('mark restaurants in the order they are marked, each once', () => {
        const marked = Favourites.none.withRestaurant(KODRA).withRestaurant(VESA);

        const again = marked.withRestaurant(KODRA);

        const restaurants = again.restaurants.toArray();
        expect(restaurants).toEqual([KODRA, VESA]);
        expect(again).toBe(marked);
    });

    it('unmark a restaurant, and change nothing for one not marked', () => {
        const marked = Favourites.none.withRestaurant(KODRA).withRestaurant(VESA);

        const unmarked = marked.withoutRestaurant(KODRA);
        const unknown = unmarked.withoutRestaurant(KODRA);

        const isKodra = unmarked.hasRestaurant(KODRA);
        const restaurants = unknown.restaurants.toArray();
        expect(isKodra).toBe(false);
        expect(restaurants).toEqual([VESA]);
    });

    it('mark dishes by restaurant and dish, each once, in the order they are marked', () => {
        const marked = Favourites.none.withDish(BURGER).withDish(PIZZA);

        const again = marked.withDish(SAME_BURGER);
        const isOtherBurger = again.hasDish(OTHER_RESTAURANTS_BURGER);

        const dishes = again.dishes.toArray();
        expect(dishes).toEqual([BURGER, PIZZA]);
        expect(again).toBe(marked);
        expect(isOtherBurger).toBe(false);
    });

    it('unmark a dish, and keep the rest', () => {
        const marked = Favourites.none.withDish(BURGER).withDish(PIZZA).withRestaurant(VESA);

        const unmarked = marked.withoutDish(SAME_BURGER);

        const dishes = unmarked.dishes.toArray();
        expect(dishes).toEqual([PIZZA]);
        expect(unmarked.restaurants.size).toBe(1);
    });

    it('are made from their fields, and cannot change', () => {
        const restaurants = List([VESA]);
        const dishes = List([BURGER]);

        const favourites = Favourites.create({ restaurants, dishes });

        const isFrozen = Object.isFrozen(favourites);
        const isBurger = favourites.hasDish(BURGER);
        expect(isBurger).toBe(true);
        expect(isFrozen).toBe(true);
    });

    it.each([
        ['a restaurant twice', List([VESA, VESA]), List<IFavouriteDish>()],
        ['a dish twice', List([VESA]), List([BURGER, SAME_BURGER])],
    ])('refuse %s', (_case, restaurants, dishes) => {
        const making = (): Favourites => Favourites.create({ restaurants, dishes });

        expect(making).toThrow(RangeError);
    });
});
