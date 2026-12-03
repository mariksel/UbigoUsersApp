import { SessionStore } from '../../application-core/account/session-store';
import type { Session } from '../../domain/account/session';
import type { FakeStore } from '../system/fake-backend/fake-store';
import type { IndexedDbFakeBackendData } from '../system/fake-backend/indexed-db-fake-backend-data';
import type { IPersistedSession } from './persisted-session';
import {
    fromPersistedSession,
    SESSION_KEY,
    SESSION_STORE,
    toPersistedSession,
} from './persisted-session';

/**
 * The session kept in the device database, `ubigo-device`, store `session`
 * (docs/design/data/persistence.md): it survives restarts, stays at a reset of the fake backend's
 * data only until the device data is emptied too, and a secure native store may replace it in I05.
 */
export class IndexedDbSessionStore extends SessionStore {
    private readonly store: FakeStore<IPersistedSession>;

    constructor(backend: IndexedDbFakeBackendData) {
        super();
        this.store = backend.store(SESSION_STORE);
    }

    async readSession(): Promise<Session | null> {
        const persisted = await this.store.get(SESSION_KEY);
        return persisted === undefined ? null : fromPersistedSession(persisted);
    }

    async saveSession(session: Session): Promise<void> {
        const persisted = toPersistedSession(session);
        await this.store.put(persisted);
    }

    async clearSession(): Promise<void> {
        await this.store.delete(SESSION_KEY);
    }
}
