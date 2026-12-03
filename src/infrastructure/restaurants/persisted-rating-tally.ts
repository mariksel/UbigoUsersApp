import type { IPersistedRecord } from '../system/fake-backend/store-definition';
import { isStoredObject, isWholeFrom } from '../system/fake-backend/stored-object';

/** The schema version this release writes rating tallies at. */
export const RATING_TALLY_SCHEMA_VERSION = 1;

/**
 * A restaurant's tally of new food scores as the fake backend stores it, in the `rating-tallies`
 * store: how many scores customers sent and their sum in stars. The seeded ratings are not
 * stored; they are sample data in the code (docs/design/data/persistence.md#data-ownership).
 */
export interface IPersistedRatingTally extends IPersistedRecord {
    /** The restaurant, which is the record's key. */
    readonly restaurantId: string;
    /** How many food scores were sent. */
    readonly ratingCount: number;
    /** Their stars added up. */
    readonly starSum: number;
}

/** Whether a stored value is a rating tally of this release's schema version. */
export function isPersistedRatingTally(value: unknown): value is IPersistedRatingTally {
    return (
        isStoredObject(value) &&
        value['schemaVersion'] === RATING_TALLY_SCHEMA_VERSION &&
        typeof value['restaurantId'] === 'string' &&
        isWholeFrom(value['ratingCount'], 0) &&
        isWholeFrom(value['starSum'], 0)
    );
}
