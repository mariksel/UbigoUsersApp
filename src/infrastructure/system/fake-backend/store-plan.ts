import type { IKeyedRecord, IRegisteredStore } from './registered-store';
import type { IPersistedRecord } from './store-definition';
import { isStoredObject, isWholeFrom } from './stored-object';

/** What the engine keeps about each store, in its `meta` store, keyed by the store's name. */
export interface IPersistedStoreMeta extends IPersistedRecord {
    /** The store's name. */
    readonly store: string;
    /** The schema version the store's records were last written at. */
    readonly recordsVersion: number;
    /** The version of the sample data the store was seeded with. */
    readonly seedVersion: number;
}

/** The meta store's own schema version. */
export const META_SCHEMA_VERSION = 1;

/** Whether a stored value is a meta record. */
export function isStoreMeta(value: unknown): value is IPersistedStoreMeta {
    return (
        isStoredObject(value) &&
        value['schemaVersion'] === META_SCHEMA_VERSION &&
        typeof value['store'] === 'string' &&
        isWholeFrom(value['recordsVersion'], 1) &&
        isWholeFrom(value['seedVersion'], 1)
    );
}

/** The meta record for a store as this release writes it. */
export const metaOf = (store: IRegisteredStore): IPersistedStoreMeta => ({
    schemaVersion: META_SCHEMA_VERSION,
    store: store.name,
    recordsVersion: store.schemaVersion,
    seedVersion: store.seedVersion,
});

/** What opening a database finds in one of its stores. */
export const StoreState = {
    /** The store is new: it is filled with its sample data. */
    New: 'new',
    /** The sample data's version changed: the old data gives way to the new sample data. */
    SeedChanged: 'seedChanged',
    /** The store was written by a later release, which this one cannot read. */
    LaterVersion: 'laterVersion',
    /** The store's records were read, some perhaps migrated and some perhaps unreadable. */
    Read: 'read',
} as const;

/** One of the values of {@link StoreState}. */
export type StoreState = (typeof StoreState)[keyof typeof StoreState];

/** What opening a database found in a store, and what it writes back. */
export interface IStorePlan {
    /** The store. */
    readonly store: IRegisteredStore;
    /** What was found. */
    readonly state: StoreState;
    /** Records read at an older schema version, migrated, to be written back. */
    readonly rewrites: readonly IKeyedRecord[];
    /** The keys of records no migration could read. */
    readonly unreadableKeys: readonly string[];
}

/** What a store holds, as one read gave it: its keys and values, in the same order. */
export interface IStoreContents {
    /** The keys, in key order. */
    readonly keys: readonly unknown[];
    /** The values, in the same order. */
    readonly values: readonly unknown[];
}

/** The plan for a store whose records were read. */
function readPlan(store: IRegisteredStore, contents: IStoreContents): IStorePlan {
    const upgrades = contents.values.map((value, index) => ({
        key: String(contents.keys[index]),
        upgraded: store.upgrade(value),
    }));
    const rewrites = upgrades.flatMap(({ key, upgraded }) =>
        upgraded?.wasMigrated === true ? [{ key, record: upgraded.record }] : [],
    );
    const unreadableKeys = upgrades
        .filter(({ upgraded }) => upgraded === undefined)
        .map(({ key }) => key);
    return { store, state: StoreState.Read, rewrites, unreadableKeys };
}

/** What opening a database finds in a store, from its meta record and its contents. */
export function planOf(
    store: IRegisteredStore,
    meta: IPersistedStoreMeta | undefined,
    contents: IStoreContents,
): IStorePlan {
    const plan = (state: StoreState): IStorePlan => ({
        store,
        state,
        rewrites: [],
        unreadableKeys: [],
    });
    if (meta === undefined) {
        return plan(StoreState.New);
    }
    if (meta.recordsVersion > store.schemaVersion) {
        return plan(StoreState.LaterVersion);
    }
    if (meta.seedVersion !== store.seedVersion) {
        return plan(StoreState.SeedChanged);
    }
    return readPlan(store, contents);
}

/** Whether a plan found data no migration can read. */
export const isUnreadable = (plan: IStorePlan): boolean =>
    plan.state === StoreState.LaterVersion || plan.unreadableKeys.length > 0;

/** Whether a plan refills its store with the sample data. */
export const isSeeding = (plan: IStorePlan): boolean => plan.state !== StoreState.Read;
