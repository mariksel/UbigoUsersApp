import { AccountFailure } from '../../application-core/account/account-failure';
import type {
    DeleteAccountFailure,
    ProfileFailure,
} from '../../application-core/account/profile-api';
import { ProfileApi } from '../../application-core/account/profile-api';
import type { SessionStore } from '../../application-core/account/session-store';
import type { PersonName } from '../../domain/account/person-name';
import type { Profile } from '../../domain/account/profile';
import type { Result } from '../../domain/system/results/result';
import { fail, succeed } from '../../domain/system/results/result';
import type { FakeStore } from '../system/fake-backend/fake-store';
import type { IndexedDbFakeBackendData } from '../system/fake-backend/indexed-db-fake-backend-data';
import type { IAccountDeletionHook } from './account-deletion-hook';
import type { IPersistedAccount } from './persisted-account';
import { ACCOUNTS_STORE, profileOf } from './persisted-account';

/**
 * The backend's profile of the signed-in customer while the fakes are bound, in the fake
 * backend's `accounts` store (docs/design/modules/account.md). It knows the caller by the session
 * kept on the device, as the HTTP adapter will send it, and refuses one the backend has ended.
 * Deleting the account asks the other modules' fakes, through the hooks the composition root
 * hands in, whether an order is in progress, then has them remove the customer's data.
 */
export class FakeProfileApi extends ProfileApi {
    private readonly accounts: FakeStore<IPersistedAccount>;

    constructor(
        private readonly backend: IndexedDbFakeBackendData,
        private readonly sessions: SessionStore,
        private readonly deletionHooks: readonly IAccountDeletionHook[],
    ) {
        super();
        this.accounts = backend.store(ACCOUNTS_STORE);
    }

    async readProfile(): Promise<Result<Profile, ProfileFailure>> {
        const caller = await this.caller();
        if (!caller.isOk) {
            return caller;
        }
        const profile = profileOf(caller.value);
        return succeed(profile);
    }

    async rename(name: PersonName): Promise<Result<Profile, ProfileFailure>> {
        const caller = await this.caller();
        if (!caller.isOk) {
            return caller;
        }
        const renamed: IPersistedAccount = {
            ...caller.value,
            firstName: name.firstName,
            lastName: name.lastName,
        };
        await this.accounts.put(renamed);
        const profile = profileOf(renamed);
        return succeed(profile);
    }

    async deleteAccount(): Promise<Result<null, DeleteAccountFailure>> {
        const caller = await this.caller();
        if (!caller.isOk) {
            return caller;
        }
        const { customerId } = profileOf(caller.value);
        const checks = this.deletionHooks.map((hook) => hook.hasActiveOrder(customerId));
        const activeOrders = await Promise.all(checks);
        if (activeOrders.includes(true)) {
            return fail(AccountFailure.OrderActive);
        }
        const erasures = this.deletionHooks.map((hook) => hook.eraseCustomer(customerId));
        await Promise.all(erasures);
        await this.accounts.delete(customerId);
        return succeed(null);
    }

    /** The signed-in caller's account, or why there is none to answer for. */
    private async caller(): Promise<Result<IPersistedAccount, ProfileFailure>> {
        const networkFailure = this.backend.takeNetworkFailure();
        if (networkFailure !== undefined) {
            return networkFailure;
        }
        const session = await this.sessions.readSession();
        if (session === null) {
            return fail(AccountFailure.SessionEnded);
        }
        const account = await this.accounts.get(session.customerId);
        if (account === undefined || !account.sessionIds.includes(session.sessionId)) {
            return fail(AccountFailure.SessionEnded);
        }
        return succeed(account);
    }
}
