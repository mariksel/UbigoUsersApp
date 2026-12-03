import type { StorageDatabase } from './storage-database';
import type { IPersistedRecord } from './store-definition';

/** A change to a store, which several can make together, in one transaction. */
export const StoreChangeKind = {
    /** Puts a record, replacing any with its key. */
    Put: 'put',
    /** Deletes the record with a key, if there is one. */
    Delete: 'delete',
} as const;

/** One of the values of {@link StoreChangeKind}. */
export type StoreChangeKind = (typeof StoreChangeKind)[keyof typeof StoreChangeKind];

/** Puts a checked record into a store. Made by `FakeStore.putting`. */
export interface IStorePut {
    /** Always a put. */
    readonly kind: typeof StoreChangeKind.Put;
    /** The database the store is in. */
    readonly database: StorageDatabase;
    /** The store's name. */
    readonly store: string;
    /** The record's key. */
    readonly key: string;
    /** The record, already checked. */
    readonly record: IPersistedRecord;
}

/** Deletes a record from a store. Made by `FakeStore.deleting`. */
export interface IStoreDelete {
    /** Always a delete. */
    readonly kind: typeof StoreChangeKind.Delete;
    /** The database the store is in. */
    readonly database: StorageDatabase;
    /** The store's name. */
    readonly store: string;
    /** The record's key. */
    readonly key: string;
}

/** A change to a store. */
export type StoreChange = IStorePut | IStoreDelete;
