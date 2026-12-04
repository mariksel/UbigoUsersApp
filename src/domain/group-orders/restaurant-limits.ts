import type { List } from 'immutable';

import type { Count } from '../system/math/math';
import { toCount } from '../system/math/math';
import { straightLineMetres } from '../system/places/geo-point';
import type { Metres } from '../system/places/numbers';
import { toMetres } from '../system/places/numbers';
import { GroupOrderFailure } from './group-order-failure';
import type { IGroupRestaurant } from './group-restaurant';

const MOST_RESTAURANTS = 3;
const FURTHEST_METRES = 2_000;

/** The most restaurants one delivery combines, a group order's included (FND-57, FND-75). */
export const MAX_RESTAURANTS: Count = toCount(MOST_RESTAURANTS);

/**
 * How far, in a straight line, each added restaurant may lie from the first restaurant
 * (FND-57).
 */
export const MAX_DISTANCE_METRES: Metres = toMetres(FURTHEST_METRES);

/** Why a restaurant cannot join the restaurants a delivery combines. */
export type RestaurantLimitFailure =
    typeof GroupOrderFailure.TooManyRestaurants | typeof GroupOrderFailure.RestaurantTooFar;

/**
 * Why a restaurant cannot be added to those a group order holds items from, first restaurant
 * first, or undefined when it can: one already there always can; a new one cannot be a fourth,
 * nor lie more than 2 km in a straight line from the first (FND-57, FND-75).
 */
export function restaurantLimitFailure(
    restaurants: List<IGroupRestaurant>,
    added: IGroupRestaurant,
): RestaurantLimitFailure | undefined {
    const isThere = restaurants.some((known) => known.restaurantId === added.restaurantId);
    if (isThere) {
        return undefined;
    }
    if (restaurants.size >= MAX_RESTAURANTS) {
        return GroupOrderFailure.TooManyRestaurants;
    }
    const first = restaurants.first();
    if (first === undefined) {
        return undefined;
    }
    const distance = straightLineMetres(first.position, added.position);
    return distance > MAX_DISTANCE_METRES ? GroupOrderFailure.RestaurantTooFar : undefined;
}

/**
 * The restaurants, after the first, that lie more than 2 km in a straight line from the first:
 * after the first restaurant's items are all gone, the next becomes the first, and any then out
 * of range is flagged for the customer to remove (FND-57).
 */
export function restaurantsOutOfRange(
    restaurants: List<IGroupRestaurant>,
): List<IGroupRestaurant> {
    const first = restaurants.first();
    if (first === undefined) {
        return restaurants;
    }
    return restaurants
        .skip(1)
        .filter(
            (restaurant) =>
                straightLineMetres(first.position, restaurant.position) > MAX_DISTANCE_METRES,
        );
}
