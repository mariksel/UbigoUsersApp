/**
 * The two IndexedDB databases (docs/design/data/persistence.md): what the server would hold, which
 * goes away with the real backend, and what the app keeps itself, which stays.
 */
export const StorageDatabase = {
    /** Fake-backend data: accounts, addresses, orders, ratings, chats, the clock's anchor. */
    FakeBackend: 'ubigo-fake-backend',
    /** Device data: the session, the cart, the current address, notifications and settings. */
    Device: 'ubigo-device',
} as const;

/** One of the values of {@link StorageDatabase}. */
export type StorageDatabase = (typeof StorageDatabase)[keyof typeof StorageDatabase];
