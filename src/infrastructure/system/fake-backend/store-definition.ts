import type { Instant } from '../../../domain/system/time/instant';
import type { StorageDatabase } from './storage-database';
import type { StoredObject } from './stored-object';

/**
 * A persisted record: a `Persisted*` type of plain JSON data (strings, numbers, booleans, null,
 * arrays and plain objects), times as ISO-8601 UTC text and money as whole lek, holding the
 * schema version it was written at (docs/design/data/persistence.md#persisted-records).
 */
export interface IPersistedRecord {
    /** The schema version the record was written at, from 1. */
    readonly schemaVersion: number;
}

/** What a store's sample data may depend on. */
export interface ISeedContext {
    /** The real time when the store is seeded: the first launch, or a reset. */
    readonly now: Instant;
}

/** One step of a store's migration chain: a record at one schema version to the next. */
export interface IStoreMigration {
    /** The schema version this step reads; it writes the next one. */
    readonly fromVersion: number;
    /**
     * The record at the next version, or undefined when it cannot be read. The engine sets its
     * `schemaVersion`.
     */
    readonly migrate: (record: StoredObject) => StoredObject | undefined;
}

/**
 * How a module's fake declares one of its stores to System's fake backend
 * (docs/design/integrations/fake-backend.md#storage-and-reset). Declare it once, as a module
 * constant, and get its handle from `IndexedDbFakeBackendData.store`.
 */
export interface IStoreDefinition<TRecord extends IPersistedRecord> {
    /** The database it is in: fake-backend data or device data. */
    readonly database: StorageDatabase;
    /** The IndexedDB store's name, as the persistence page lists it, such as `orders`. */
    readonly name: string;
    /** The schema version this release writes, from 1. Raise it with a migration. */
    readonly schemaVersion: number;
    /**
     * The sample data's version, from 1. Raising it replaces the stored data with the new sample
     * data: the whole fake backend for fake-backend data, this store alone for device data.
     */
    readonly seedVersion: number;
    /** A record's key in the store, unique within it. */
    readonly keyOf: (record: TRecord) => string;
    /** The sample data the store starts with, and a reset restores; none for most device data. */
    readonly seed: (context: ISeedContext) => readonly TRecord[];
    /** The migration chain, one step for each schema version before this release's. */
    readonly migrations: readonly IStoreMigration[];
    /** Whether a stored value, at this release's schema version, is one of the store's records. */
    readonly isRecord: (value: unknown) => value is TRecord;
}
