import { isWellFormedId } from '../../domain/system/ids/branded-id';
import type { IPersistedRecord } from '../system/fake-backend/store-definition';
import { isStoredObject } from '../system/fake-backend/stored-object';

/** The schema version this release writes favourites at. */
export const FAVOURITES_SCHEMA_VERSION = 1;

/** A favourite dish as it is stored: the restaurant and the dish on its menu. */
export interface IPersistedFavouriteDish {
    /** The restaurant whose menu has the dish. */
    readonly restaurantId: string;
    /** The dish, by its menu item's ID. */
    readonly dishId: string;
}

/**
 * A customer's favourites as the fake backend stores them, in the `favourites` store, keyed by
 * the customer (docs/design/modules/favourites.md), each in the order it was marked.
 */
export interface IPersistedFavourites extends IPersistedRecord {
    /** The customer whose favourites they are, which is the record's key. */
    readonly customerId: string;
    /** The favourite restaurants' IDs. */
    readonly restaurants: readonly string[];
    /** The favourite dishes. */
    readonly dishes: readonly IPersistedFavouriteDish[];
}

const isId = (value: unknown): boolean => typeof value === 'string' && isWellFormedId(value);

/** Whether a stored value is a favourite dish. */
const isDish = (value: unknown): boolean =>
    isStoredObject(value) && isId(value['restaurantId']) && isId(value['dishId']);

/** Whether a stored value is a customer's favourites of this release's schema version. */
export function isPersistedFavourites(value: unknown): value is IPersistedFavourites {
    if (!isStoredObject(value)) {
        return false;
    }
    const restaurants = value['restaurants'];
    const dishes = value['dishes'];
    return (
        value['schemaVersion'] === FAVOURITES_SCHEMA_VERSION &&
        isId(value['customerId']) &&
        Array.isArray(restaurants) &&
        restaurants.every(isId) &&
        Array.isArray(dishes) &&
        dishes.every(isDish)
    );
}
