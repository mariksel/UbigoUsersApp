import { StorageDatabase } from '../system/fake-backend/storage-database';
import type { IStoreDefinition } from '../system/fake-backend/store-definition';
import type { IPersistedChat } from './persisted-chat';
import { CHAT_SCHEMA_VERSION, isPersistedChat } from './persisted-chat';

/**
 * The fake backend's `driver-chats` store: each conversation with an order's driver, kept as a
 * support chat is, and apart from the `chats` store, so neither chat sees the other's
 * conversations (FND-90, FND-99). Empty at first and after a reset; what sample data it holds is
 * not decided yet.
 */
export const DRIVER_CHATS_STORE: IStoreDefinition<IPersistedChat> = {
    database: StorageDatabase.FakeBackend,
    name: 'driver-chats',
    schemaVersion: CHAT_SCHEMA_VERSION,
    seedVersion: 1,
    keyOf: (record) => record.conversationId,
    seed: () => [],
    migrations: [],
    isRecord: isPersistedChat,
};
