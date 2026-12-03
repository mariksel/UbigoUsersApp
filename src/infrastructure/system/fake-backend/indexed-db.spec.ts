import { IDBFactory } from 'fake-indexeddb';
import { describe, expect, it } from 'vitest';

import { committed, deleted, opened, settled } from './indexed-db';

/** A request or transaction that fails, with or without saying why. */
function failing(error: Error | null): {
    error: Error | null;
    onerror?: () => void;
    onabort?: () => void;
} {
    return { error };
}

describe('the IndexedDB helpers', () => {
    it.each([
        ['the error storage gave', new Error('Quota exceeded.'), 'Quota exceeded.'],
        ['a plain error when storage gave none', null, 'A device storage request failed.'],
    ])('fail a request with %s', async (_case, error, message) => {
        const request = failing(error);
        const result = settled(request as unknown as IDBRequest);

        request.onerror!();

        await expect(result).rejects.toThrow(message);
    });

    it.each([
        ['onerror', 'A device storage transaction failed.'],
        ['onabort', 'A device storage transaction was aborted.'],
    ] as const)('fail a transaction on %s', async (handler, message) => {
        const transaction = failing(null);
        const result = committed(transaction as unknown as IDBTransaction);

        transaction[handler]!();

        await expect(result).rejects.toThrow(message);
    });

    it('fail to open a database at a lower version than it has', async () => {
        const factory = new IDBFactory();
        const database = await opened(factory, 'test', 2, () => undefined);
        database.close();

        const opening = opened(factory, 'test', 1, () => undefined);

        await expect(opening).rejects.toThrow();
    });

    it('delete a database', async () => {
        const factory = new IDBFactory();
        const database = await opened(factory, 'test', 1, (created) => {
            created.createObjectStore('store');
        });
        database.close();

        await deleted(factory, 'test');
        const reopened = await opened(factory, 'test', undefined, () => undefined);

        const names = [...reopened.objectStoreNames];
        expect(names).toEqual([]);
    });
});
