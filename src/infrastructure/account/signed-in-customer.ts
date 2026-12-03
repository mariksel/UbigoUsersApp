import type { SessionStore } from '../../application-core/account/session-store';
import type { CustomerId } from '../../domain/account/customer-id';
import type { FakeStore } from '../system/fake-backend/fake-store';
import type { IndexedDbFakeBackendData } from '../system/fake-backend/indexed-db-fake-backend-data';
import type { IPersistedAccount } from './persisted-account';
import { ACCOUNTS_STORE } from './persisted-account';

/**
 * The customer the fake backend answers for: the one whose session the device keeps, while their
 * account still holds it, as a server checks the session an HTTP adapter sends. The composition
 * root gives it to fakes of modules that cannot use Account, such as Addresses.
 */
export class FakeSignedInCustomer {
    private readonly accounts: FakeStore<IPersistedAccount>;

    constructor(
        backend: IndexedDbFakeBackendData,
        private readonly sessions: SessionStore,
    ) {
        this.accounts = backend.store(ACCOUNTS_STORE);
    }

    /** The signed-in customer's ID, or undefined when no one is signed in or the session ended. */
    async customerId(): Promise<CustomerId | undefined> {
        const session = await this.sessions.readSession();
        if (session === null) {
            return undefined;
        }
        const account = await this.accounts.get(session.customerId);
        const isCurrent = account?.sessionIds.includes(session.sessionId) === true;
        return isCurrent ? session.customerId : undefined;
    }
}
