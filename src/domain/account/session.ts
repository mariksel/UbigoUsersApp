import type { PhoneNumber } from '../system/albania/phone-number';
import type { FieldsOf } from '../system/classes/fields-of';
import type { Instant } from '../system/time/instant';
import type { CustomerId } from './customer-id';
import type { SessionId } from './session-id';

/**
 * Who is signed in on this device: kept across restarts until the customer signs out or deletes
 * the account (REQ-SIGN-10). One at a time.
 */
export class Session {
    /** A session from its fields. */
    static create({ sessionId, customerId, phoneNumber, startedAt }: FieldsOf<Session>): Session {
        return new Session(sessionId, customerId, phoneNumber, startedAt);
    }

    declare private readonly brand: never;

    private constructor(
        /** The session, as the backend knows it. */
        readonly sessionId: SessionId,
        /** The signed-in customer. */
        readonly customerId: CustomerId,
        /** The number the customer signed in with. */
        readonly phoneNumber: PhoneNumber,
        /** When the customer signed in. */
        readonly startedAt: Instant,
    ) {
        Object.freeze(this);
    }
}
