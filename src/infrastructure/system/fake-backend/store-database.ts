import { committed, deleted, opened, settled } from './indexed-db';
import type { IKeyedRecord, IRegisteredStore } from './registered-store';
import { META_STORE } from './registered-store';
import type { StorageDatabase } from './storage-database';
import type { IPersistedRecord, ISeedContext } from './store-definition';
import type { StoreChange } from './store-change';
import { StoreChangeKind } from './store-change';
import type { IPersistedStoreMeta, IStoreContents, IStorePlan } from './store-plan';
import { isSeeding, isStoreMeta, isUnreadable, metaOf, planOf, StoreState } from './store-plan';
import { UnreadableData } from './unreadable-data';

/** What a database needs besides its stores. */
export interface IStoreDatabaseOptions {
    /** Where IndexedDB comes from: the browser's, or `fake-indexeddb` in tests. */
    readonly factory: IDBFactory;
    /** The database. */
    readonly name: StorageDatabase;
    /** What it does with stored data no migration can read. */
    readonly unreadableData: UnreadableData;
    /** What the sample data may depend on, when a store is seeded. */
    readonly seedContext: () => ISeedContext;
    /** Called when unreadable data has made the whole database go back to its sample data. */
    readonly onUnreadableReset: () => void;
}

/** The values of a list storage gave, or none when it gave something else. */
function listOf(value: unknown): readonly unknown[] {
    if (!Array.isArray(value)) {
        return [];
    }
    const values: readonly unknown[] = value;
    return values;
}

/** The contents of each store, read at once. */
async function contentsOf(
    database: IDBDatabase,
    stores: readonly IRegisteredStore[],
): Promise<{ metas: readonly IPersistedStoreMeta[]; contents: readonly IStoreContents[] }> {
    const names = stores.map((store) => store.name);
    const transaction = database.transaction([META_STORE, ...names], 'readonly');
    const metaRequest = transaction.objectStore(META_STORE).getAll();
    const requests = names.map((name) => {
        const objectStore = transaction.objectStore(name);
        const keys = objectStore.getAllKeys();
        const values = objectStore.getAll();
        return Promise.all([settled(keys), settled(values)]);
    });
    const storedMetas = await settled(metaRequest);
    const read = await Promise.all(requests);
    const metas = listOf(storedMetas).filter(isStoreMeta);
    const contents = read.map(([keys, values]) => ({
        keys: listOf(keys),
        values: listOf(values),
    }));
    return { metas, contents };
}

/** What a plan writes back to its store: its sample data, or its migrated records. */
interface IPlannedWrite {
    readonly plan: IStorePlan;
    readonly seeds: readonly IKeyedRecord[];
}

/** Writes what a plan found back: sample data, migrated records, and unreadable ones dropped. */
function applyPlan(transaction: IDBTransaction, { plan, seeds }: IPlannedWrite): void {
    const objectStore = transaction.objectStore(plan.store.name);
    if (isSeeding(plan)) {
        objectStore.clear();
        seeds.forEach(({ key, record }) => objectStore.put(record, key));
    } else {
        plan.rewrites.forEach(({ key, record }) => objectStore.put(record, key));
        plan.unreadableKeys.forEach((key) => objectStore.delete(key));
    }
    const meta = metaOf(plan.store);
    transaction.objectStore(META_STORE).put(meta, plan.store.name);
}

/**
 * One IndexedDB database of the fake backend's engine, with the stores registered with it. It
 * opens on first use: it makes the stores it lacks, seeds the new ones, migrates older records,
 * and deals with data no migration can read. A store registered after it opened makes it open
 * again with that store added. Every operation waits for the database to be ready.
 */
export class StoreDatabase {
    private stores: readonly IRegisteredStore[] = [];
    private connection: Promise<IDBDatabase> | undefined;
    private isStale = false;

    constructor(private readonly options: IStoreDatabaseOptions) {}

    /** Adds a store. Registering the same definition again does nothing. */
    register(store: IRegisteredStore): void {
        const existing = this.stores.find(({ name }) => name === store.name);
        if (existing !== undefined) {
            if (existing.definition !== store.definition) {
                throw new Error(
                    `Two different stores are named "${store.name}" in ${this.options.name}.`,
                );
            }
            return;
        }
        this.stores = [...this.stores, store];
        this.isStale = this.connection !== undefined;
    }

    /** Whether a store of this name is registered. */
    has(name: string): boolean {
        return this.stores.some((store) => store.name === name);
    }

    /** The value stored under a key, as storage gives it, or undefined for none. */
    async get(store: string, key: string): Promise<unknown> {
        const database = await this.ready();
        const transaction = database.transaction(store, 'readonly');
        const request = transaction.objectStore(store).get(key);
        return settled(request);
    }

    /** Every value in a store, in key order, as storage gives them. */
    async getAll(store: string): Promise<readonly unknown[]> {
        const database = await this.ready();
        const transaction = database.transaction(store, 'readonly');
        const request = transaction.objectStore(store).getAll();
        const values = await settled(request);
        return listOf(values);
    }

    /** Makes changes together, in one transaction: all of them, or none. */
    async write(changes: readonly StoreChange[]): Promise<void> {
        if (changes.length === 0) {
            return;
        }
        const database = await this.ready();
        const storeNames = changes.map((change) => change.store);
        const names = [...new Set(storeNames)];
        const transaction = database.transaction(names, 'readwrite');
        const done = committed(transaction);
        changes.forEach((change) => {
            const objectStore = transaction.objectStore(change.store);
            if (change.kind === StoreChangeKind.Put) {
                objectStore.put(change.record, change.key);
            } else {
                objectStore.delete(change.key);
            }
        });
        await done;
    }

    /**
     * Reads the value under a key and writes what `change` makes of it, in one transaction, so no
     * other change comes between. `change` returns the record to put, or undefined to delete it.
     */
    async update(
        store: string,
        key: string,
        change: (stored: unknown) => IPersistedRecord | undefined,
    ): Promise<IPersistedRecord | undefined> {
        const database = await this.ready();
        const transaction = database.transaction(store, 'readwrite');
        const done = committed(transaction);
        done.catch(() => {
            // A failed change is reported by the result below; the abort it causes is expected.
        });
        const objectStore = transaction.objectStore(store);
        const request = objectStore.get(key);
        const result = new Promise<IPersistedRecord | undefined>((resolve, reject) => {
            request.onsuccess = (): void => {
                try {
                    const next = change(request.result);
                    if (next === undefined) {
                        objectStore.delete(key);
                    } else {
                        objectStore.put(next, key);
                    }
                    resolve(next);
                } catch (error: unknown) {
                    transaction.abort();
                    const reason =
                        error instanceof Error ? error : new Error('A store update failed.');
                    reject(reason);
                }
            };
            request.onerror = (): void => {
                reject(request.error ?? new Error('A device storage request failed.'));
            };
        });
        const next = await result;
        await done;
        return next;
    }

    /** Empties every store, by deleting the database; it opens again, seeded, on next use. */
    async reset(): Promise<void> {
        const previous = this.connection;
        this.connection = undefined;
        this.isStale = false;
        if (previous !== undefined) {
            await this.closed(previous);
        }
        await deleted(this.options.factory, this.options.name);
    }

    /** Closes the database; it opens again on next use. */
    async close(): Promise<void> {
        const previous = this.connection;
        this.connection = undefined;
        if (previous !== undefined) {
            await this.closed(previous);
        }
    }

    /** The open database, opening it, or opening it again with stores added since. */
    private ready(): Promise<IDBDatabase> {
        if (this.connection !== undefined && !this.isStale) {
            return this.connection;
        }
        const previous = this.connection;
        this.isStale = false;
        const connection = this.reopened(previous);
        this.connection = connection;
        connection.catch(() => {
            if (this.connection === connection) {
                this.connection = undefined;
            }
        });
        return connection;
    }

    private async reopened(previous: Promise<IDBDatabase> | undefined): Promise<IDBDatabase> {
        if (previous !== undefined) {
            await this.closed(previous);
        }
        return this.connected();
    }

    private async closed(connection: Promise<IDBDatabase>): Promise<void> {
        try {
            const database = await connection;
            database.close();
        } catch {
            // A connection that never opened has nothing to close.
        }
    }

    /** Opens the database with every registered store, and makes its data readable. */
    private async connected(): Promise<IDBDatabase> {
        const database = await this.withEveryStore();
        const plans = await this.plansFor(database);
        const isResetting =
            this.options.unreadableData === UnreadableData.ResetDatabase &&
            plans.some((plan) => isUnreadable(plan) || plan.state === StoreState.SeedChanged);
        if (isResetting) {
            database.close();
            await deleted(this.options.factory, this.options.name);
            if (plans.some(isUnreadable)) {
                this.options.onUnreadableReset();
            }
            return this.connected();
        }
        await this.applied(database, plans);
        return database;
    }

    /** The database, opened again at a higher version when it lacks a registered store. */
    private async withEveryStore(): Promise<IDBDatabase> {
        const { factory, name } = this.options;
        const createMissing = (database: IDBDatabase): void => {
            this.missingIn(database).forEach((store) => database.createObjectStore(store));
        };
        const database = await opened(factory, name, undefined, createMissing);
        if (this.missingIn(database).length === 0) {
            return this.watched(database);
        }
        const version = database.version + 1;
        database.close();
        const upgraded = await opened(factory, name, version, createMissing);
        return this.watched(upgraded);
    }

    /** Closes the database when another tab needs to upgrade or delete it. */
    private watched(database: IDBDatabase): IDBDatabase {
        database.onversionchange = (): void => {
            database.close();
            this.connection = undefined;
        };
        return database;
    }

    private missingIn(database: IDBDatabase): readonly string[] {
        const names = [META_STORE, ...this.stores.map((store) => store.name)];
        return names.filter((name) => !database.objectStoreNames.contains(name));
    }

    private async plansFor(database: IDBDatabase): Promise<readonly IStorePlan[]> {
        const { metas, contents } = await contentsOf(database, this.stores);
        return this.stores.map((store, index) => {
            const meta = metas.find((candidate) => candidate.store === store.name);
            const stored = contents[index] ?? { keys: [], values: [] };
            return planOf(store, meta, stored);
        });
    }

    private async applied(database: IDBDatabase, plans: readonly IStorePlan[]): Promise<void> {
        const changing = plans.filter(
            (plan) =>
                isSeeding(plan) || plan.rewrites.length > 0 || plan.unreadableKeys.length > 0,
        );
        if (changing.length === 0) {
            return;
        }
        const context = this.options.seedContext();
        const writes = changing.map((plan) => {
            const seeds = isSeeding(plan) ? plan.store.seed(context) : [];
            return { plan, seeds };
        });
        const names = changing.map((plan) => plan.store.name);
        const transaction = database.transaction([META_STORE, ...names], 'readwrite');
        const done = committed(transaction);
        writes.forEach((write) => {
            applyPlan(transaction, write);
        });
        await done;
    }
}
