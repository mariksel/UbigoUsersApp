import type { Session } from '../../domain/account/session';

/**
 * The session kept on the device, in the device database, across restarts (REQ-SIGN-10). The
 * implementation is `IndexedDbSessionStore`; a secure native store may replace it in I05
 * (docs/design/modules/account.md).
 */
export abstract class SessionStore {
    /** The session kept on the device; null when no one is signed in, or it could not be read. */
    abstract readSession(): Promise<Session | null>;

    /** Keeps a new session, replacing any other: one at a time. */
    abstract saveSession(session: Session): Promise<void>;

    /** Forgets the session, as signing out or deleting the account does. */
    abstract clearSession(): Promise<void>;
}
