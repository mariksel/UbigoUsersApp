import type { CustomerId } from '../../domain/account/customer-id';
import type { Instant } from '../../domain/system/time/instant';
import type { FakeMembershipApi } from '../membership/fake-membership-api';
import { OrderMembership } from './order-membership';

/**
 * The Orders fake's view of memberships, served by the Membership fake as the backend: whether a
 * named customer is a member, with no session and no "fail the next call".
 */
export class MembershipOrderMembership extends OrderMembership {
    constructor(private readonly memberships: FakeMembershipApi) {
        super();
    }

    isMemberAt(customerId: CustomerId, at: Instant): Promise<boolean> {
        return this.memberships.isCustomerMemberAt(customerId, at);
    }
}
