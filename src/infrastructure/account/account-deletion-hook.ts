import type { CustomerId } from '../../domain/account/customer-id';

/**
 * What another module's fake does when the fake backend is asked to delete an account
 * (REQ-PROF-7): Orders says whether an order is in progress, which stops the deletion, and the
 * fakes that keep the customer's data, such as their addresses, chat and ratings, remove it.
 * Account uses no other module, so the composition root hands these in.
 */
export interface IAccountDeletionHook {
    /** Whether the customer has an order in progress. */
    hasActiveOrder(customerId: CustomerId): Promise<boolean>;

    /** Removes what this fake keeps for the customer. */
    eraseCustomer(customerId: CustomerId): Promise<void>;
}
