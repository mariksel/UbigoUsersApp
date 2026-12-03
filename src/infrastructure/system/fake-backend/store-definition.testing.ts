import type { IPersistedRecord, IStoreDefinition, IStoreMigration } from './store-definition';
import { StorageDatabase } from './storage-database';
import { isStoredObject } from './stored-object';

/** A record of the test stores: a name, and a note added at schema version 2. */
export interface IPersistedNote extends IPersistedRecord {
    readonly id: string;
    readonly text: string;
    readonly note?: string;
}

/** Whether a stored value is a note at a schema version, with a note from version 2. */
function isNoteAt(version: number): (value: unknown) => value is IPersistedNote {
    return (value: unknown): value is IPersistedNote =>
        isStoredObject(value) &&
        value['schemaVersion'] === version &&
        typeof value['id'] === 'string' &&
        typeof value['text'] === 'string' &&
        (version === 1 || typeof value['note'] === 'string');
}

/** Version 1 to 2: adds a note; refuses a record whose text is "refuse". */
export const ADD_NOTE: IStoreMigration = {
    fromVersion: 1,
    migrate: (record) =>
        record['text'] === 'refuse' ? undefined : { ...record, note: 'migrated' },
};

/** A note at schema version 1. */
export const noteV1 = (id: string, text: string): IPersistedNote => ({
    schemaVersion: 1,
    id,
    text,
});

/** A note at schema version 2. */
export const noteV2 = (id: string, text: string, note: string): IPersistedNote => ({
    schemaVersion: 2,
    id,
    text,
    note,
});

/** A test store definition, in a database, at schema version 1 or 2, with its sample data. */
export function notesStore(
    overrides: Partial<IStoreDefinition<IPersistedNote>> = {},
): IStoreDefinition<IPersistedNote> {
    const schemaVersion = overrides.schemaVersion ?? 1;
    return {
        database: StorageDatabase.FakeBackend,
        name: 'notes',
        schemaVersion,
        seedVersion: 1,
        keyOf: (record) => record.id,
        seed: () =>
            schemaVersion === 1
                ? [noteV1('seeded', 'sample')]
                : [noteV2('seeded', 'sample', 'seeded')],
        migrations: schemaVersion === 1 ? [] : [ADD_NOTE],
        isRecord: isNoteAt(schemaVersion),
        ...overrides,
    };
}

/** Puts a raw value straight into a store, as another release might have stored it. */
export function putRaw(
    factory: IDBFactory,
    database: string,
    store: string,
    key: string,
    value: unknown,
): Promise<void> {
    return new Promise((resolve, reject) => {
        const request = factory.open(database);
        request.onsuccess = (): void => {
            const connection = request.result;
            const transaction = connection.transaction(store, 'readwrite');
            transaction.objectStore(store).put(value, key);
            transaction.oncomplete = (): void => {
                connection.close();
                resolve();
            };
            transaction.onerror = (): void => {
                connection.close();
                const failed = new Error('Could not put the raw value.');
                reject(failed);
            };
        };
    });
}

/** Reads a raw value straight from a store. */
export function getRaw(
    factory: IDBFactory,
    database: string,
    store: string,
    key: string,
): Promise<unknown> {
    return new Promise((resolve) => {
        const request = factory.open(database);
        request.onsuccess = (): void => {
            const connection = request.result;
            const transaction = connection.transaction(store, 'readonly');
            const read = transaction.objectStore(store).get(key);
            read.onsuccess = (): void => {
                const value: unknown = read.result;
                connection.close();
                resolve(value);
            };
        };
    });
}
