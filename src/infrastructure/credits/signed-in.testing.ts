import type { CustomerId } from '../../domain/account/customer-id';
import { toCustomerId } from '../../domain/account/customer-id';
import type { FakeSignedInCustomer } from '../account/signed-in-customer';

/** The customer the tests sign in as. */
export const TEST_CUSTOMER_ID = toCustomerId('customer-1');

/** Another customer, who is not signed in. */
export const OTHER_CUSTOMER_ID = toCustomerId('customer-2');

/** The caller a fake answers for, in tests: whoever the test says is signed in. */
export class StubSignedIn implements Pick<FakeSignedInCustomer, 'customerId'> {
    /** The signed-in customer, or undefined for no one. */
    current: CustomerId | undefined = TEST_CUSTOMER_ID;

    customerId(): Promise<CustomerId | undefined> {
        return Promise.resolve(this.current);
    }
}
