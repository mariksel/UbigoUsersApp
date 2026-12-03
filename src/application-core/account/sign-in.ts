import type { Profile } from '../../domain/account/profile';
import type { Session } from '../../domain/account/session';

/** A verified code: the session it starts, and the customer it signed in. */
export interface ISignIn {
    /** The new session, which the app keeps on the device. */
    readonly session: Session;
    /** The customer's profile; a new customer's has no name yet (REQ-SIGN-7). */
    readonly profile: Profile;
    /** Whether the number had no account, so one was made (REQ-SIGN-6). */
    readonly isNewCustomer: boolean;
}
