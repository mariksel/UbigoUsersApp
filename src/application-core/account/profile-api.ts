import type { PersonName } from '../../domain/account/person-name';
import type { Profile } from '../../domain/account/profile';
import type { NetworkFailure } from '../../domain/system/results/network-failure';
import type { Result } from '../../domain/system/results/result';
import type { AccountFailure } from './account-failure';

/** Why the profile could not be read or renamed. */
export type ProfileFailure = typeof AccountFailure.SessionEnded | NetworkFailure;

/** Why the account could not be deleted. */
export type DeleteAccountFailure =
    typeof AccountFailure.SessionEnded | typeof AccountFailure.OrderActive | NetworkFailure;

/**
 * The backend's profile of the signed-in customer: read it, change the name (the phone number
 * cannot change, REQ-PROF-2), and delete the account (REQ-PROF-6, REQ-PROF-7). The fake is
 * `FakeProfileApi` (docs/design/modules/account.md).
 */
export abstract class ProfileApi {
    /** The signed-in customer's profile. */
    abstract readProfile(): Promise<Result<Profile, ProfileFailure>>;

    /** Gives the signed-in customer a new name, as a new customer does once (REQ-SIGN-7). */
    abstract rename(name: PersonName): Promise<Result<Profile, ProfileFailure>>;

    /**
     * Deletes the signed-in customer's account, with their addresses, chat and ratings; past
     * orders stay as the restaurant's records. Refused while an order is in progress.
     */
    abstract deleteAccount(): Promise<Result<null, DeleteAccountFailure>>;
}
