import { isStarScore } from '../../domain/ratings/numbers';
import type { IPersistedRecord, IStoreMigration } from '../system/fake-backend/store-definition';
import type { StoredObject } from '../system/fake-backend/stored-object';
import { isStoredObject } from '../system/fake-backend/stored-object';
import { isIsoTime } from '../system/time/iso-time';

/**
 * The schema version this release writes ratings at. Version 2 gives each restaurant of the order
 * its own food score (FND-63), lets a pickup order have no delivery score (FND-100), and records
 * whether the comment was posted as a public review (FND-85).
 */
export const RATING_SCHEMA_VERSION = 2;

/** The food stars given one restaurant an order came from, as a rating stores them. */
export interface IPersistedFoodScore {
    /** The restaurant. */
    readonly restaurantId: string;
    /** Stars for its food, from 1 to 5. */
    readonly foodScore: number;
}

/**
 * A rating as the fake backend stores it, in the `ratings` store, keyed by its order: one per
 * delivered order (docs/design/data/persistence.md#data-ownership).
 */
export interface IPersistedRating extends IPersistedRecord {
    /** The order rated, which is the record's key. */
    readonly orderId: string;
    /** The customer who placed and rated it. */
    readonly customerId: string;
    /** The food stars for each restaurant it came from, in the order's order. */
    readonly foodScores: readonly IPersistedFoodScore[];
    /** Stars for the delivery, from 1 to 5; null for a pickup order. */
    readonly deliveryScore: number | null;
    /** The comment, trimmed; null for none. */
    readonly comment: string | null;
    /** Whether the comment was posted as a public review. */
    readonly isCommentPublic: boolean;
    /** When it was sent, as ISO-8601 UTC. */
    readonly ratedAt: string;
}

const isScore = (value: unknown): boolean => typeof value === 'number' && isStarScore(value);

/** Whether a stored value is one restaurant's food score. */
const isFoodScore = (value: unknown): boolean =>
    isStoredObject(value) &&
    typeof value['restaurantId'] === 'string' &&
    isScore(value['foodScore']);

/** Whether a stored value is a list of food scores, one at least. */
const isFoodScoreList = (value: unknown): boolean =>
    Array.isArray(value) && value.length > 0 && value.every(isFoodScore);

/** Whether a stored value is a delivery score, or null for none. */
const isDeliveryScore = (value: unknown): boolean => value === null || isScore(value);

/** Whether a stored object has the comment's fields. */
const hasComment = (value: StoredObject): boolean =>
    (value['comment'] === null || typeof value['comment'] === 'string') &&
    typeof value['isCommentPublic'] === 'boolean';

/** Whether a stored value is a rating of this release's schema version. */
export function isPersistedRating(value: unknown): value is IPersistedRating {
    return (
        isStoredObject(value) &&
        value['schemaVersion'] === RATING_SCHEMA_VERSION &&
        typeof value['orderId'] === 'string' &&
        typeof value['customerId'] === 'string' &&
        isFoodScoreList(value['foodScores']) &&
        isDeliveryScore(value['deliveryScore']) &&
        hasComment(value) &&
        isIsoTime(value['ratedAt'])
    );
}

/**
 * Reads a version 1 rating, of one restaurant's order, as version 2: its one food score becomes
 * that restaurant's, and its comment, which was never public then, stays private.
 */
function fromVersionOne(record: StoredObject): StoredObject {
    const { restaurantId, foodScore, ...rest } = record;
    return {
        ...rest,
        foodScores: [{ restaurantId, foodScore }],
        isCommentPublic: false,
    };
}

/** The ratings store's migration chain, from version 1. */
export const RATING_MIGRATIONS: readonly IStoreMigration[] = [
    { fromVersion: 1, migrate: fromVersionOne },
];
