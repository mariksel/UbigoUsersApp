import { afterEach, describe, expect, it } from 'vitest';

import { AccountFailure } from '../../application-core/account/account-failure';
import type { IReturnCreditsRequest } from '../../application-core/credits/return-credits-request';
import type { ISpendCreditsRequest } from '../../application-core/credits/spend-credits-request';
import { FixedRandomSource } from '../../application-core/system/randomness/fixed-random-source.testing';
import { ManualClock } from '../../application-core/system/time/manual-clock.testing';
import { daysOf } from '../../domain/credits/credit-expiry';
import { CreditFailure } from '../../domain/credits/credit-failure';
import { toCreditGrantId } from '../../domain/credits/credit-grant-id';
import { CreditSource } from '../../domain/credits/credit-source';
import type { CreditSpendId } from '../../domain/credits/credit-spend-id';
import { toCreditSpendId } from '../../domain/credits/credit-spend-id';
import { toIdempotencyKey } from '../../domain/system/ids/idempotency-key';
import { toOrderId } from '../../domain/system/ids/order-id';
import { toMoney } from '../../domain/system/money/numbers';
import { NetworkFailure } from '../../domain/system/results/network-failure';
import type { ITestFakeBackend } from '../system/fake-backend/fake-backend.testing';
import { testFakeBackend } from '../system/fake-backend/fake-backend.testing';
import type { IndexedDbFakeBackendData } from '../system/fake-backend/indexed-db-fake-backend-data';
import type { IGrantCreditsRequest } from './credit-grants';
import { CREDITS_STORE } from './credits-store';
import { sampleCreditLedgers } from './sample-credits';
import { FakeCreditsApi } from './fake-credits-api';
import { isPersistedCreditLedger } from './persisted-credit-ledger';
import { OTHER_CUSTOMER_ID, StubSignedIn, TEST_CUSTOMER_ID } from './signed-in.testing';

const ORDER_ID = toOrderId('order-1');
const UNKNOWN_SPEND = toCreditSpendId('spend-unknown');
const A_YEAR_LATER = daysOf(365);
const FRACTIONS = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9];

type StorageFactory = ITestFakeBackend['factory'];

interface ITestCredits {
    readonly backend: IndexedDbFakeBackendData;
    readonly factory: StorageFactory;
    readonly clock: ManualClock;
    readonly signedIn: StubSignedIn;
    readonly credits: FakeCreditsApi;
}

const OPENED: IndexedDbFakeBackendData[] = [];

/** The Credits fake over a fake backend, with the test customer signed in. */
function testCredits(factory?: StorageFactory, clock = new ManualClock()): ITestCredits {
    const fake = testFakeBackend(factory);
    OPENED.push(fake.backend);
    const signedIn = new StubSignedIn();
    const random = new FixedRandomSource(FRACTIONS);
    const credits = new FakeCreditsApi(fake.backend, signedIn, clock, random);
    return { backend: fake.backend, factory: fake.factory, clock, signedIn, credits };
}

/** A grant of goodwill, to the test customer unless told otherwise. */
const grantOf = (
    amount: number,
    key = 'grant-key-1',
    customerId = TEST_CUSTOMER_ID,
): IGrantCreditsRequest => ({
    idempotencyKey: toIdempotencyKey(key),
    customerId,
    source: CreditSource.SupportGoodwill,
    amount: toMoney(amount),
});

const spendOf = (amount: number, key = 'spend-key-1', total = 1000): ISpendCreditsRequest => ({
    idempotencyKey: toIdempotencyKey(key),
    orderId: ORDER_ID,
    amount: toMoney(amount),
    orderTotal: toMoney(total),
});

const returnOf = (spendId: CreditSpendId, key = 'return-key-1'): IReturnCreditsRequest => ({
    idempotencyKey: toIdempotencyKey(key),
    spendId,
});

/** Grants credits to the test customer. */
async function granted(credits: FakeCreditsApi, amount: number, key?: string): Promise<void> {
    const request = grantOf(amount, key);
    await credits.grant(request);
}

/** Spends credits, which must succeed, and gives the spend's ID. */
async function spent(credits: FakeCreditsApi, amount: number): Promise<CreditSpendId> {
    const request = spendOf(amount);
    const result = await credits.spend(request);
    if (!result.isOk) {
        throw new Error(`The spend failed with ${result.code}.`);
    }
    return result.value.id;
}

/** The signed-in customer's balance, or -1 when the wallet could not be read. */
async function balanceOf(credits: FakeCreditsApi): Promise<number> {
    const wallet = await credits.wallet();
    return wallet.isOk ? wallet.value.balance : -1;
}

afterEach(async () => {
    const closing = OPENED.splice(0).map((backend) => backend.close());
    await Promise.all(closing);
});

describe('the credits fake', () => {
    it('starts a customer with no credits', async () => {
        const { credits } = testCredits();

        const balance = await balanceOf(credits);

        expect(balance).toBe(0);
    });

    it('adds a grant to the balance, earned now and expiring 12 months later', async () => {
        const { credits, clock } = testCredits();
        await granted(credits, 300);

        const wallet = await credits.wallet();

        const grants = wallet.isOk ? wallet.value.grants.toArray() : [];
        expect(wallet.isOk && wallet.value.balance).toBe(300);
        const now = clock.now();
        expect(grants[0]?.earnedAt).toEqual(now);
        expect(grants[0]?.expiresAt.epochMilliseconds).toBe(1_827_835_200_000);
    });

    it('shows credits within 30 days of expiry as expiring soon', async () => {
        const { credits, clock } = testCredits();
        await granted(credits, 300);
        const nearlyAYear = daysOf(340);
        clock.advanceBy(nearlyAYear);
        await granted(credits, 200, 'grant-key-2');

        const wallet = await credits.wallet();

        expect(wallet.isOk && wallet.value.expiringSoon).toBe(300);
    });

    it('grants once for each key', async () => {
        const { credits } = testCredits();
        const request = grantOf(300);
        const first = await credits.grant(request);

        const again = await credits.grant(request);
        const balance = await balanceOf(credits);

        expect(again).toEqual(first);
        expect(balance).toBe(300);
    });

    it('refuses a grant of nothing', async () => {
        const { credits } = testCredits();
        const request = grantOf(0);

        const result = await credits.grant(request);

        expect(result).toEqual({ isOk: false, code: CreditFailure.NoAmount });
    });

    it('grants to the customer named, whoever is signed in', async () => {
        const { credits, signedIn } = testCredits();
        const request = grantOf(300, 'grant-key-1', OTHER_CUSTOMER_ID);
        await credits.grant(request);

        const mine = await balanceOf(credits);
        signedIn.current = OTHER_CUSTOMER_ID;
        const theirs = await balanceOf(credits);

        expect(mine).toBe(0);
        expect(theirs).toBe(300);
    });

    it('lets a grant expire on the clock', async () => {
        const { credits, clock } = testCredits();
        await granted(credits, 300);
        clock.advanceBy(A_YEAR_LATER);

        const balance = await balanceOf(credits);

        expect(balance).toBe(0);
    });

    it('spends credits, closest to expiry first', async () => {
        const { credits, clock } = testCredits();
        await granted(credits, 200, 'grant-old');
        const aDay = daysOf(1);
        clock.advanceBy(aDay);
        await granted(credits, 200, 'grant-new');
        const request = spendOf(250);

        const result = await credits.spend(request);
        const balance = await balanceOf(credits);

        const portions = result.isOk ? result.value.portions.toArray() : [];
        const amounts = portions.map((portion) => portion.amount);
        expect(amounts).toEqual([200, 50]);
        expect(balance).toBe(150);
    });

    it('spends once for each key', async () => {
        const { credits } = testCredits();
        await granted(credits, 300);
        const request = spendOf(100);
        const first = await credits.spend(request);

        const again = await credits.spend(request);
        const balance = await balanceOf(credits);

        expect(again).toEqual(first);
        expect(balance).toBe(200);
    });

    it.each([
        ['no amount', 0, 1000, CreditFailure.NoAmount],
        ['more than the order total', 300, 200, CreditFailure.OverOrderTotal],
        ['more than the balance', 301, 1000, CreditFailure.NotEnough],
    ])('refuses to spend %s', async (_case, amount, total, code) => {
        const { credits } = testCredits();
        await granted(credits, 300);
        const request = spendOf(amount, 'spend-key-1', total);

        const result = await credits.spend(request);

        expect(result).toEqual({ isOk: false, code });
    });

    it('returns a spend with the original expiry dates', async () => {
        const { credits } = testCredits();
        await granted(credits, 300);
        const before = await credits.wallet();
        const spendId = await spent(credits, 300);
        const request = returnOf(spendId);

        const result = await credits.returnSpend(request);
        const after = await credits.wallet();

        expect(result.isOk && result.value.returnedAt !== null).toBe(true);
        expect(after).toEqual(before);
    });

    it('leaves a grant expired meanwhile expired when its spend comes back', async () => {
        const { credits, clock } = testCredits();
        await granted(credits, 300);
        const spendId = await spent(credits, 100);
        clock.advanceBy(A_YEAR_LATER);
        const request = returnOf(spendId);

        await credits.returnSpend(request);
        const balance = await balanceOf(credits);

        expect(balance).toBe(0);
    });

    it('returns once for each key, and refuses a second return under another', async () => {
        const { credits } = testCredits();
        await granted(credits, 300);
        const spendId = await spent(credits, 100);
        const request = returnOf(spendId);
        const other = returnOf(spendId, 'return-key-2');
        const first = await credits.returnSpend(request);

        const again = await credits.returnSpend(request);
        const refused = await credits.returnSpend(other);
        const balance = await balanceOf(credits);

        expect(again).toEqual(first);
        expect(refused).toEqual({ isOk: false, code: CreditFailure.AlreadyReturned });
        expect(balance).toBe(300);
    });

    it("refuses to return another customer's spend", async () => {
        const { credits, signedIn } = testCredits();
        await granted(credits, 300);
        const spendId = await spent(credits, 100);
        signedIn.current = OTHER_CUSTOMER_ID;
        const request = returnOf(spendId);

        const result = await credits.returnSpend(request);

        expect(result).toEqual({ isOk: false, code: CreditFailure.SpendNotFound });
    });

    const calls = [
        ['the wallet', (credits: FakeCreditsApi): Promise<unknown> => credits.wallet()],
        [
            'a spend',
            (credits: FakeCreditsApi): Promise<unknown> => {
                const request = spendOf(100);
                return credits.spend(request);
            },
        ],
        [
            'a return',
            (credits: FakeCreditsApi): Promise<unknown> => {
                const request = returnOf(UNKNOWN_SPEND);
                return credits.returnSpend(request);
            },
        ],
    ] as const;

    it.each(calls)('fails %s when the next call is set to fail, once', async (_case, call) => {
        const { credits, backend } = testCredits();
        backend.failNextCall();

        const failed = await call(credits);
        const next = await credits.wallet();

        expect(failed).toEqual({ isOk: false, code: NetworkFailure.Unavailable });
        expect(next.isOk).toBe(true);
    });

    it.each(calls)('refuses %s when no one is signed in', async (_case, call) => {
        const { credits, signedIn } = testCredits();
        signedIn.current = undefined;

        const result = await call(credits);

        expect(result).toEqual({ isOk: false, code: AccountFailure.SessionEnded });
    });

    it('leaves the switch to fail the next call for the app when granting', async () => {
        const { credits, backend } = testCredits();
        backend.failNextCall();
        const request = grantOf(100);

        const result = await credits.grant(request);

        expect(result.isOk).toBe(true);
        const isFailing = backend.isNextCallFailing();
        expect(isFailing).toBe(true);
    });

    it("expires a grant at once for Demo, in whichever customer's ledger", async () => {
        const { credits, signedIn } = testCredits();
        const request = grantOf(300, 'grant-key-1', OTHER_CUSTOMER_ID);
        const made = await credits.grant(request);
        const grantId = made.isOk ? made.value.id : toCreditGrantId('none');

        const result = await credits.expireGrant(grantId);
        signedIn.current = OTHER_CUSTOMER_ID;
        const balance = await balanceOf(credits);

        expect(result.isOk).toBe(true);
        expect(balance).toBe(0);
    });

    it('finds no grant to expire that does not exist', async () => {
        const { credits } = testCredits();
        await granted(credits, 300);
        const grantId = toCreditGrantId('grant-unknown');

        const result = await credits.expireGrant(grantId);

        expect(result).toEqual({ isOk: false, code: CreditFailure.GrantNotFound });
    });

    it('keeps the credits across a restart, and a reset empties them', async () => {
        const first = testCredits();
        await granted(first.credits, 300);
        await first.backend.close();

        const reopened = testCredits(first.factory, first.clock);
        const kept = await balanceOf(reopened.credits);
        await reopened.backend.reset();
        const afterReset = await balanceOf(reopened.credits);

        expect(kept).toBe(300);
        expect(afterReset).toBe(0);
    });

    it('stores ledgers it can read back', async () => {
        const { credits, backend, clock } = testCredits();
        await granted(credits, 300);
        const spendId = await spent(credits, 100);
        const request = returnOf(spendId);
        await credits.returnSpend(request);
        const store = backend.store(CREDITS_STORE);

        const records = await store.getAll();

        const isEveryLedger = records.every(isPersistedCreditLedger);
        const now = clock.now();
        const seeded = sampleCreditLedgers(now).length;
        expect(isEveryLedger).toBe(true);
        expect(records).toHaveLength(seeded + 1);
    });
});

describe("a stored credit ledger's check", () => {
    const grant = {
        id: 'grant-1',
        idempotencyKey: null,
        source: CreditSource.GiftCard,
        amount: 100,
        earnedAt: '2026-12-03T12:00:00.000Z',
        expiresAt: '2027-12-03T12:00:00.000Z',
        remaining: 0,
    };
    const spend = {
        id: 'spend-1',
        idempotencyKey: 'key-1',
        orderId: 'order-1',
        amount: 100,
        spentAt: '2026-12-03T12:00:00.000Z',
        portions: [{ grantId: 'grant-1', amount: 100 }],
        returnedAt: null,
        returnKey: null,
        partReturns: [
            {
                idempotencyKey: 'part-1',
                amount: 40,
                at: '2026-12-03T13:00:00.000Z',
                portions: [{ grantId: 'grant-1', amount: 40 }],
            },
        ],
    };
    const valid = { schemaVersion: 2, customerId: 'customer-1', grants: [grant], spends: [spend] };
    const partReturn = spend.partReturns[0];

    it.each([
        ['a well-formed ledger', valid, true],
        ['another schema version', { ...valid, schemaVersion: 1 }, false],
        [
            'a spend without part returns',
            { ...valid, spends: [{ ...spend, partReturns: null }] },
            false,
        ],
        [
            'a part return of nothing',
            { ...valid, spends: [{ ...spend, partReturns: [{ ...partReturn, amount: 0 }] }] },
            false,
        ],
        ['an unknown source', { ...valid, grants: [{ ...grant, source: 'referral' }] }, false],
        ['a grant of nothing', { ...valid, grants: [{ ...grant, amount: 0 }] }, false],
        ['portions not in a list', { ...valid, spends: [{ ...spend, portions: {} }] }, false],
        ['a bad return time', { ...valid, spends: [{ ...spend, returnedAt: 'soon' }] }, false],
        ['grants not in a list', { ...valid, grants: null }, false],
    ])('takes %s: %s', (_case, record, isExpected) => {
        const isLedger = isPersistedCreditLedger(record);

        expect(isLedger).toBe(isExpected);
    });
});
