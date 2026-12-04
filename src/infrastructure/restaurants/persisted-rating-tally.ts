import type { IPersistedRecord, IStoreMigration } from '../system/fake-backend/store-definition';
import type { StoredObject } from '../system/fake-backend/stored-object';
import { isStoredObject, isWholeFrom } from '../system/fake-backend/stored-object';

/**
 * The schema version this release writes rating tallies at. Version 2 adds the food scores
 * taken back as customers change or delete their public reviews (U221).
 */
export const RATING_TALLY_SCHEMA_VERSION = 2;

/**
 * A restaurant's tally of new food scores as the fake backend stores it, in the `rating-tallies`
 * store: how many scores customers sent and their sum in stars, and how many they took back and
 * their sum. The seeded ratings are not stored; they are sample data in the code
 * (docs/design/data/persistence.md#data-ownership).
 */
export interface IPersistedRatingTally extends IPersistedRecord {
    /** The restaurant, which is the record's key. */
    readonly restaurantId: string;
    /** How many food scores were sent. */
    readonly ratingCount: number;
    /** Their stars added up. */
    readonly starSum: number;
    /** How many food scores were taken back, as a review's stars changed or it was deleted. */
    readonly withdrawnCount: number;
    /** Their stars added up. */
    readonly withdrawnStarSum: number;
}

/** Whether a stored value is a rating tally of this release's schema version. */
export function isPersistedRatingTally(value: unknown): value is IPersistedRatingTally {
    return (
        isStoredObject(value) &&
        value['schemaVersion'] === RATING_TALLY_SCHEMA_VERSION &&
        typeof value['restaurantId'] === 'string' &&
        ['ratingCount', 'starSum', 'withdrawnCount', 'withdrawnStarSum'].every((key) =>
            isWholeFrom(value[key], 0),
        )
    );
}

/** A version 1 tally, from before scores could be taken back: none were. */
const withNoneWithdrawn = (record: StoredObject): StoredObject => ({
    ...record,
    withdrawnCount: 0,
    withdrawnStarSum: 0,
});

/** The rating tallies store's migration chain, from version 1. */
export const RATING_TALLY_MIGRATIONS: readonly IStoreMigration[] = [
    { fromVersion: 1, migrate: withNoneWithdrawn },
];
