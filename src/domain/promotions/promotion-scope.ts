import type { Set } from 'immutable';

import type { Cuisine } from '../restaurants/cuisine';
import type { City } from '../system/albania/city';
import type { FieldsOf } from '../system/classes/fields-of';
import type { RestaurantId } from '../system/ids/restaurant-id';
import { PromotionFailure } from './promotion-failure';
import type { IPromotionPlace } from './promotion-order';

/** Why a place is outside a scope: the first of the scope's limits it fails. */
export type ScopeFailure =
    | typeof PromotionFailure.WrongRestaurant
    | typeof PromotionFailure.WrongCategory
    | typeof PromotionFailure.WrongCity;

/**
 * Where a promotion applies: certain restaurants, food categories or cities, or everywhere for
 * each limit it leaves out (FND-65, FND-71).
 */
export class PromotionScope {
    /** A scope with no limits: every restaurant, in every category and city. */
    static readonly everywhere = new PromotionScope(null, null, null);

    /** A scope from its limits, each null for none, or a set of at least one. */
    static create({ restaurants, categories, cities }: FieldsOf<PromotionScope>): PromotionScope {
        const isEmpty = [restaurants, categories, cities].some(
            (limit) => limit !== null && limit.isEmpty(),
        );
        if (isEmpty) {
            throw new RangeError('A scope limit needs one value at least, or none at all.');
        }
        return new PromotionScope(restaurants, categories, cities);
    }

    declare private readonly brand: never;

    private constructor(
        /** The restaurants it applies at; null for all. */
        readonly restaurants: Set<RestaurantId> | null,
        /** The food categories it applies to; null for all. */
        readonly categories: Set<Cuisine> | null,
        /** The cities it applies in; null for all. */
        readonly cities: Set<City> | null,
    ) {
        Object.freeze(this);
    }

    /** The first limit a place fails, in that order: restaurant, category, city; or undefined. */
    failureFor(place: IPromotionPlace): ScopeFailure | undefined {
        if (this.restaurants !== null && !this.restaurants.has(place.restaurantId)) {
            return PromotionFailure.WrongRestaurant;
        }
        const category = place.foodCategory;
        if (this.categories !== null && (category === null || !this.categories.has(category))) {
            return PromotionFailure.WrongCategory;
        }
        if (this.cities !== null && !this.cities.has(place.city)) {
            return PromotionFailure.WrongCity;
        }
        return undefined;
    }

    /** Whether a place is within every limit. */
    includes(place: IPromotionPlace): boolean {
        return this.failureFor(place) === undefined;
    }
}
