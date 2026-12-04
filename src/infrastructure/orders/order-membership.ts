import type { CustomerId } from '../../domain/account/customer-id';
import type { Instant } from '../../domain/system/time/instant';

/**
 * The memberships as the Orders fake reads them on the backend's side, for the member's free
 * delivery (FND-78, FND-97). It names the customer, as the backend does, rather than reading the
 * device's session, and never uses up Demo's "fail the next call". The composition root binds it
 * to the Membership fake.
 */
export abstract class OrderMembership {
    /** Whether a customer has the member's benefits at a moment. */
    abstract isMemberAt(customerId: CustomerId, at: Instant): Promise<boolean>;
}
