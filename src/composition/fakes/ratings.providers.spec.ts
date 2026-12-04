import { afterEach, describe, expect, it } from 'vitest';

import type { CustomerId } from '../../domain/account/customer-id';
import { required } from '../../domain/system/validation/required';
import { ACCOUNTS_STORE, DEMO_CUSTOMER_ID } from '../../infrastructure/account/persisted-account';
import { testFakeBackend } from '../../infrastructure/system/fake-backend/fake-backend.testing';
import { AccountReviewerNames, AccountSignedInReviewer } from './ratings.providers';

const TEST = testFakeBackend();

afterEach(async () => {
    await TEST.backend.close();
});

describe("the names public reviews show, from the Account fake's accounts", () => {
    it("are a customer's first name and last initial", async () => {
        const names = new AccountReviewerNames(TEST.backend);

        const name = await names.nameOf(DEMO_CUSTOMER_ID);

        expect(name).toMatchObject({ firstName: 'Demo', lastInitial: 'C' });
    });

    it('are none for a customer with no account', async () => {
        const names = new AccountReviewerNames(TEST.backend);

        const name = await names.nameOf('no-such-customer');

        expect(name).toBeUndefined();
    });

    it('are none for a customer who has given no name', async () => {
        const names = new AccountReviewerNames(TEST.backend);
        const accounts = TEST.backend.store(ACCOUNTS_STORE);
        const account = await accounts.get(DEMO_CUSTOMER_ID);
        const demo = required(account, 'the demo account');
        await accounts.put({ ...demo, firstName: null, lastName: null });

        const name = await names.nameOf(DEMO_CUSTOMER_ID);

        expect(name).toBeUndefined();
    });
});

describe('the customer who changes their own reviews (U221)', () => {
    it('is the signed-in customer', async () => {
        const reviewer = new AccountSignedInReviewer({
            customerId: (): Promise<CustomerId | undefined> => Promise.resolve(DEMO_CUSTOMER_ID),
        });

        const result = await reviewer.customerId();

        expect(result).toEqual({ isOk: true, value: DEMO_CUSTOMER_ID });
    });

    it('is refused as session.ended when no one is signed in', async () => {
        const reviewer = new AccountSignedInReviewer({
            customerId: (): Promise<CustomerId | undefined> => Promise.resolve(undefined),
        });

        const result = await reviewer.customerId();

        expect(result).toEqual({ isOk: false, code: 'session.ended' });
    });
});
