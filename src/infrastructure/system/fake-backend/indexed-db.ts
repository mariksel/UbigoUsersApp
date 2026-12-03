/*
 * Small helpers over IndexedDB's requests and transactions, which the fake backend's databases
 * share. Each operation issues its requests at once, then waits, so no transaction is left idle.
 */

/** A request's result, once it succeeds, as storage gave it: checked before it is used. */
export function settled(request: IDBRequest): Promise<unknown> {
    return new Promise((resolve, reject) => {
        request.onsuccess = (): void => {
            const result: unknown = request.result;
            resolve(result);
        };
        request.onerror = (): void => {
            reject(request.error ?? new Error('A device storage request failed.'));
        };
    });
}

/** Once a transaction has committed, or why it did not. */
export function committed(transaction: IDBTransaction): Promise<void> {
    return new Promise((resolve, reject) => {
        transaction.oncomplete = (): void => {
            resolve();
        };
        transaction.onerror = (): void => {
            reject(transaction.error ?? new Error('A device storage transaction failed.'));
        };
        transaction.onabort = (): void => {
            reject(transaction.error ?? new Error('A device storage transaction was aborted.'));
        };
    });
}

/**
 * Opens a database, at its current version when none is given, running `upgrade` when the
 * version is raised.
 */
export function opened(
    factory: IDBFactory,
    name: string,
    version: number | undefined,
    upgrade: (database: IDBDatabase) => void,
): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
        const request = version === undefined ? factory.open(name) : factory.open(name, version);
        request.onupgradeneeded = (): void => {
            upgrade(request.result);
        };
        request.onsuccess = (): void => {
            resolve(request.result);
        };
        request.onerror = (): void => {
            reject(request.error ?? new Error('Device storage could not be opened.'));
        };
    });
}

/** Deletes a database, once every connection to it has closed. */
export function deleted(factory: IDBFactory, name: string): Promise<void> {
    return new Promise((resolve, reject) => {
        const request = factory.deleteDatabase(name);
        request.onsuccess = (): void => {
            resolve();
        };
        request.onerror = (): void => {
            reject(request.error ?? new Error('Device storage could not be deleted.'));
        };
    });
}
