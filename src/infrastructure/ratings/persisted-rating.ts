import { isStarScore } from '../../domain/ratings/numbers';
import type { IPersistedRecord } from '../system/fake-backend/store-definition';
import { isStoredObject } from '../system/fake-backend/stored-object';
import { isIsoTime } from '../system/time/iso-time';

/** The schema version this release writes ratings at. */
export const RATING_SCHEMA_VERSION = 1;

/**
 * A rating as the fake backend stores it, in the `ratings` store, keyed by its order: one per
 * delivered order (docs/design/data/persistence.md#data-ownership).
 */
export interface IPersistedRating extends IPersistedRecord {
    /** The order rated, which is the record's key. */
    readonly orderId: string;
    /** The customer who placed and rated it. */
    readonly customerId: string;
    /** The restaurant that prepared it. */
    readonly restaurantId: string;
    /** Stars for the food, from 1 to 5. */
    readonly foodScore: number;
    /** Stars for the delivery, from 1 to 5. */
    readonly deliveryScore: number;
    /** The comment, trimmed; null for none. */
    readonly comment: string | null;
    /** When it was sent, as ISO-8601 UTC. */
    readonly ratedAt: string;
}

const isScore = (value: unknown): boolean => typeof value === 'number' && isStarScore(value);

/** Whether a stored value is a rating of this release's schema version. */
export function isPersistedRating(value: unknown): value is IPersistedRating {
    return (
        isStoredObject(value) &&
        value['schemaVersion'] === RATING_SCHEMA_VERSION &&
        typeof value['orderId'] === 'string' &&
        typeof value['customerId'] === 'string' &&
        typeof value['restaurantId'] === 'string' &&
        isScore(value['foodScore']) &&
        isScore(value['deliveryScore']) &&
        (value['comment'] === null || typeof value['comment'] === 'string') &&
        isIsoTime(value['ratedAt'])
    );
}
