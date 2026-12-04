import { StorageDatabase } from '../system/fake-backend/storage-database';
import type { IPersistedRecord, IStoreDefinition } from '../system/fake-backend/store-definition';
import { isStoredObject } from '../system/fake-backend/stored-object';
import { isIsoTime } from '../system/time/iso-time';

/** The schema version this release writes news cursors at. */
export const NEWS_CURSOR_SCHEMA_VERSION = 1;

/**
 * How far the fake push service has told a customer the news it finds by reading the backend's
 * state (credits, the membership, problem reports and group orders), as the backend remembers
 * what it has pushed: in the `news-cursors` store of `ubigo-fake-backend`, keyed by customer
 * (docs/design/data/persistence.md#data-ownership).
 */
export interface IPersistedNewsCursor extends IPersistedRecord {
    /** The customer, which is the record's key. */
    readonly customerId: string;
    /** The moment the news told covers up to, as ISO-8601 UTC. */
    readonly toldUpTo: string;
}

/** Whether a stored value is a news cursor of this release's schema version. */
export function isPersistedNewsCursor(value: unknown): value is IPersistedNewsCursor {
    return (
        isStoredObject(value) &&
        value['schemaVersion'] === NEWS_CURSOR_SCHEMA_VERSION &&
        typeof value['customerId'] === 'string' &&
        isIsoTime(value['toldUpTo'])
    );
}

/**
 * The fake backend's `news-cursors` store: empty at first and after a reset, so the sample data's
 * past is never told as news; a customer's cursor starts when the push service first reads for
 * them.
 */
export const NEWS_CURSORS_STORE: IStoreDefinition<IPersistedNewsCursor> = {
    database: StorageDatabase.FakeBackend,
    name: 'news-cursors',
    schemaVersion: NEWS_CURSOR_SCHEMA_VERSION,
    seedVersion: 1,
    keyOf: (record) => record.customerId,
    seed: () => [],
    migrations: [],
    isRecord: isPersistedNewsCursor,
};
