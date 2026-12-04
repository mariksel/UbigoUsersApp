import { isWhole } from '../../domain/system/math/math';
import type { IPersistedRecord, IStoreMigration } from '../system/fake-backend/store-definition';
import type { StoredObject } from '../system/fake-backend/stored-object';
import { isStoredObject } from '../system/fake-backend/stored-object';
import { isIsoTime } from '../system/time/iso-time';

/**
 * The schema version this release writes reviews at. Version 2 lets a review have no name, for a
 * customer who has given none, shown as "Ubigo customer" (FND-100, U196); version 3 keeps when
 * its customer last edited it (U221).
 */
export const REVIEW_SCHEMA_VERSION = 3;

/** The most stars a review's food score can have. */
const MOST_STARS = 5;

/** A restaurant's reply to a review, as it is stored with the review. */
export interface IPersistedReviewReply {
    /** What the restaurant wrote, trimmed. */
    readonly text: string;
    /** When it replied, as ISO-8601 UTC. */
    readonly repliedAt: string;
}

/**
 * A public review as the fake backend stores it, in the `reviews` store that the Restaurants
 * fake owns and the Ratings fake adds to
 * (docs/design/integrations/fake-backend.md#planned-for-i02-e08). It keeps the order and
 * customer it came from, which are never served, and whether Ubigo hid it.
 */
export interface IPersistedReview extends IPersistedRecord {
    /** The review, which is the record's key. */
    readonly reviewId: string;
    /** The restaurant it is about. */
    readonly restaurantId: string;
    /** The rated order it came from. */
    readonly orderId: string;
    /** The customer who wrote it. */
    readonly customerId: string;
    /** The customer's first name; null, with the initial, for a customer who has given none. */
    readonly firstName: string | null;
    /** The first letter of the customer's last name; null when the first name is. */
    readonly lastInitial: string | null;
    /** The food stars, from 1 to 5. */
    readonly stars: number;
    /** The comment, trimmed. */
    readonly comment: string;
    /** When it was posted, as ISO-8601 UTC. */
    readonly postedAt: string;
    /** When its customer last changed its comment or stars, as ISO-8601 UTC; null when never. */
    readonly editedAt: string | null;
    /** The restaurant's reply, or null before it replies. */
    readonly reply: IPersistedReviewReply | null;
    /** Whether Ubigo hid it as abusive, so it is no longer served. */
    readonly isHidden: boolean;
}

const isText = (value: unknown): boolean => typeof value === 'string' && value !== '';

/** Whether a stored value is a reply as a review keeps it. */
function isReply(value: unknown): boolean {
    return (
        value === null ||
        (isStoredObject(value) && isText(value['text']) && isIsoTime(value['repliedAt']))
    );
}

/** Whether a stored object holds a review's IDs. */
const hasIds = (value: StoredObject): boolean =>
    isText(value['reviewId']) &&
    isText(value['restaurantId']) &&
    isText(value['orderId']) &&
    isText(value['customerId']);

/** Whether a stored value is a whole number of stars from 1 to 5. */
const isStars = (value: unknown): boolean =>
    typeof value === 'number' && isWhole(value, 1) && value <= MOST_STARS;

/** Whether a stored object holds a writer's name, or none for both of its parts. */
const hasName = (value: StoredObject): boolean =>
    (isText(value['firstName']) && isText(value['lastInitial'])) ||
    (value['firstName'] === null && value['lastInitial'] === null);

/** Whether a stored object holds what a review shows: its writer, stars, comment and date. */
const hasDetails = (value: StoredObject): boolean =>
    hasName(value) &&
    isStars(value['stars']) &&
    isText(value['comment']) &&
    isIsoTime(value['postedAt']) &&
    (value['editedAt'] === null || isIsoTime(value['editedAt']));

/** Whether a stored value is a review of this release's schema version. */
export function isPersistedReview(value: unknown): value is IPersistedReview {
    return (
        isStoredObject(value) &&
        value['schemaVersion'] === REVIEW_SCHEMA_VERSION &&
        hasIds(value) &&
        hasDetails(value) &&
        isReply(value['reply']) &&
        typeof value['isHidden'] === 'boolean'
    );
}

/** A version 2 review, from before reviews could be edited: never edited. */
const withNoEdit = (record: StoredObject): StoredObject => ({ ...record, editedAt: null });

/**
 * The reviews store's migration chain, from version 1. A version 1 review always had a name, so it
 * reads as version 2 unchanged; a version 2 review was never edited (U221).
 */
export const REVIEW_MIGRATIONS: readonly IStoreMigration[] = [
    { fromVersion: 1, migrate: (record: StoredObject): StoredObject => record },
    { fromVersion: 2, migrate: withNoEdit },
];
