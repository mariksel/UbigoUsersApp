import { afterEach, describe, expect, it } from 'vitest';

import type { IJoinMembershipRequest } from '../../application-core/membership/join-membership-request';
import { ManualClock } from '../../application-core/system/time/manual-clock.testing';
import { toCustomerId } from '../../domain/account/customer-id';
import { toCount } from '../../domain/system/math/math';
import { MembershipFailure } from '../../domain/membership/membership-failure';
import { MembershipState } from '../../domain/membership/membership-state';
import { toCardId } from '../../domain/payments/card-id';
import { toExpiryMonth, toExpiryYear } from '../../domain/payments/numbers';
import { PaymentFailure } from '../../domain/payments/payment-failure';
import { PaymentPurpose } from '../../domain/payments/payment-purpose';
import { toIdempotencyKey } from '../../domain/system/ids/idempotency-key';
import { NetworkFailure } from '../../domain/system/results/network-failure';
import type { FailureCode, Result } from '../../domain/system/results/result';
import { Duration } from '../../domain/system/time/duration';
import { DEMO_CUSTOMER_ID } from '../account/persisted-account';
import type { ITestPayments, StorageFactory } from '../payments/payments.testing';
import {
    paymentsMadeIn,
    signIn,
    signOut,
    testPayments,
    valueOf,
} from '../payments/payments.testing';
import { DEMO_CARD_ID } from '../payments/sample-cards';
import type { IndexedDbFakeBackendData } from '../system/fake-backend/indexed-db-fake-backend-data';
import { fromIsoTime, toIsoTime } from '../system/time/iso-time';
import { FakeMembershipApi } from './fake-membership-api';
import { testCardNumber } from '../payments/test-cards';

const DEMO_CARD = toCardId(DEMO_CARD_ID);
const OTHER_CUSTOMER = toCustomerId('other-customer');
const TRIAL = Duration.ofMinutes(14 * 24 * 60);
const ONE_MINUTE = Duration.ofMinutes(1);
const ONE_DAY = Duration.ofMinutes(24 * 60);
const FORTY_DAYS = Duration.ofMinutes(40 * 24 * 60);
const THREE_DAYS = Duration.ofMinutes(3 * 24 * 60);
const UNKNOWN_CARD = toCardId('unknown-card');

/** A request to join with a card, the demo card unless told otherwise. */
const joinRequest = (cardId = DEMO_CARD, key = 'join-1'): IJoinMembershipRequest => ({
    cardId,
    idempotencyKey: toIdempotencyKey(key),
});

const JOIN_WITH_DEMO_CARD = joinRequest();

/** The Membership fake over the Payments fake, for a test. */
interface ITestMembership extends ITestPayments {
    readonly membership: FakeMembershipApi;
}

const OPENED: IndexedDbFakeBackendData[] = [];

/** The Membership fake with the demo customer signed in, over the storage given or a fresh one. */
async function testMembership(
    factory?: StorageFactory,
    clock = new ManualClock(),
): Promise<ITestMembership> {
    const test = testPayments(factory, clock);
    OPENED.push(test.backend);
    const membership = new FakeMembershipApi(
        test.backend,
        test.signedIn,
        test.payments,
        test.clock,
        test.random,
    );
    await signIn(test);
    return { ...test, membership };
}

/** The demo customer's membership fake, joined with the demo card. */
async function joinedMembership(): Promise<ITestMembership> {
    const test = await testMembership();
    await test.membership.join(JOIN_WITH_DEMO_CARD);
    return test;
}

/** The amounts and purposes of every card payment made, oldest first. */
async function paymentsMade({ backend }: ITestPayments): Promise<readonly string[]> {
    const stored = await paymentsMadeIn(backend);
    return stored
        .toSorted((first, second) => first.paidAt.localeCompare(second.paidAt))
        .map((record) => `${record.amount} ${record.purpose}`);
}

/** Where the signed-in customer's membership stands now. */
async function stateOf({ membership }: ITestMembership): Promise<string | undefined> {
    const read = await membership.membership();
    return valueOf(read)?.state;
}

afterEach(async () => {
    const closing = OPENED.splice(0).map((backend) => backend.close());
    await Promise.all(closing);
});

describe('the Membership fake: joining', () => {
    it('has no membership for a customer who never joined', async () => {
        const { membership } = await testMembership();

        const read = await membership.membership();

        expect(read).toEqual({ isOk: true, value: undefined });
    });

    it('starts the free trial on joining, charging nothing', async () => {
        const test = await testMembership();

        const joined = await test.membership.join(JOIN_WITH_DEMO_CARD);

        const charged = await paymentsMade(test);
        const trialEnd = test.clock.now().plus(TRIAL);
        expect(joined).toMatchObject({
            isOk: true,
            value: {
                state: MembershipState.Trial,
                benefitsEndAt: null,
                renewsAt: trialEnd,
                membership: { cardId: DEMO_CARD, customerId: DEMO_CUSTOMER_ID },
            },
        });
        expect(charged).toEqual([]);
    });

    it('joins once for one idempotency key', async () => {
        const { membership } = await testMembership();

        const first = await membership.join(JOIN_WITH_DEMO_CARD);
        const again = await membership.join(JOIN_WITH_DEMO_CARD);

        expect(again).toEqual(first);
    });

    it('refuses to join again while a member', async () => {
        const { membership } = await joinedMembership();
        const again = joinRequest(DEMO_CARD, 'join-2');

        const joined = await membership.join(again);

        expect(joined).toEqual({ isOk: false, code: MembershipFailure.AlreadyMember });
    });

    it('refuses to join again while cancelled, before the benefits end', async () => {
        const test = await joinedMembership();
        await test.membership.cancel();
        const again = joinRequest(DEMO_CARD, 'join-2');

        const joined = await test.membership.join(again);

        expect(joined).toEqual({ isOk: false, code: MembershipFailure.AlreadyMember });
    });

    it('joins again once over, with no second trial, charging the first month', async () => {
        const test = await joinedMembership();
        await test.membership.cancel();
        test.clock.advanceBy(TRIAL);
        const again = joinRequest(DEMO_CARD, 'join-2');

        const joined = await test.membership.join(again);

        const charged = await paymentsMade(test);
        const snapshot = valueOf(joined);
        expect(snapshot).toMatchObject({
            state: MembershipState.Active,
            membership: { hasTrial: false },
        });
        expect(snapshot.version.paidMonths.size).toBe(1);
        expect(charged).toEqual([`1500 ${PaymentPurpose.Membership}`]);
    });

    it('makes no membership when the card refuses the first month of a later one', async () => {
        const test = await joinedMembership();
        await test.membership.cancel();
        test.clock.advanceBy(TRIAL);
        test.payments.refuseNextCharge();
        const again = joinRequest(DEMO_CARD, 'join-2');

        const joined = await test.membership.join(again);

        const state = await stateOf(test);
        expect(joined).toEqual({ isOk: false, code: PaymentFailure.CardRefused });
        expect(state).toBe(MembershipState.Ended);
    });

    it('refuses to start the trial with an expired card, though it charges nothing (U227)', async () => {
        const test = await testMembership();
        const saved = await test.payments.saveCard({
            cardNumber: testCardNumber('4444', ' '),
            expiryMonth: toExpiryMonth(12),
            expiryYear: toExpiryYear(2026),
            idempotencyKey: toIdempotencyKey('save-december'),
        });
        test.clock.advanceBy(FORTY_DAYS);
        const expired = joinRequest(valueOf(saved).id);

        const joined = await test.membership.join(expired);

        const state = await stateOf(test);
        expect(joined).toEqual({ isOk: false, code: PaymentFailure.CardExpired });
        expect(state).toBeUndefined();
    });

    it('refuses to rejoin with an expired card as expired, charging nothing (U209)', async () => {
        const test = await joinedMembership();
        const saved = await test.payments.saveCard({
            cardNumber: testCardNumber('4444', ' '),
            expiryMonth: toExpiryMonth(12),
            expiryYear: toExpiryYear(2026),
            idempotencyKey: toIdempotencyKey('save-december'),
        });
        await test.membership.cancel();
        test.clock.advanceBy(FORTY_DAYS);
        const expired = joinRequest(valueOf(saved).id, 'join-2');

        const joined = await test.membership.join(expired);

        const charged = await paymentsMade(test);
        expect(joined).toEqual({ isOk: false, code: PaymentFailure.CardExpired });
        expect(charged).toEqual([]);
    });

    it('refuses a card the customer has not saved', async () => {
        const { membership } = await testMembership();
        const unknown = joinRequest(UNKNOWN_CARD);

        const joined = await membership.join(unknown);

        expect(joined).toEqual({ isOk: false, code: PaymentFailure.CardNotFound });
    });

    it("refuses another customer's card", async () => {
        const test = await testMembership();
        await signIn(test, OTHER_CUSTOMER);

        const joined = await test.membership.join(JOIN_WITH_DEMO_CARD);

        expect(joined).toEqual({ isOk: false, code: PaymentFailure.CardNotFound });
    });
});

describe('the Membership fake: renewing', () => {
    it('charges 1,500 ALL to the card when the trial ends', async () => {
        const test = await joinedMembership();
        test.clock.advanceBy(TRIAL);

        const state = await stateOf(test);

        const charged = await paymentsMade(test);
        expect(state).toBe(MembershipState.Active);
        expect(charged).toEqual([`1500 ${PaymentPurpose.Membership}`]);
    });

    it('charges nothing more until the next month starts', async () => {
        const test = await joinedMembership();
        test.clock.advanceBy(TRIAL);
        await test.membership.membership();
        test.clock.advanceBy(ONE_DAY);

        await test.membership.membership();

        const charged = await paymentsMade(test);
        expect(charged).toHaveLength(1);
    });

    it('charges every month due since it was last read: 17 December and 17 January', async () => {
        const test = await joinedMembership();
        test.clock.advanceBy(TRIAL);
        test.clock.advanceBy(FORTY_DAYS);

        const read = await test.membership.membership();

        const charged = await paymentsMade(test);
        expect(charged).toHaveLength(2);
        expect(valueOf(read)?.version.paidMonths.size).toBe(2);
    });

    it('renews on the trial end day each month, or the last day, without drift (U222)', async () => {
        const joinedAt = fromIsoTime('2027-01-16T23:30:00.000Z');
        const clock = new ManualClock(joinedAt);
        const test = await testMembership(undefined, clock);
        await test.membership.join(JOIN_WITH_DEMO_CARD);
        const fourthMonth = fromIsoTime('2027-04-29T22:30:00.000Z');
        clock.setTo(fourthMonth);

        const read = await test.membership.membership();

        const starts = valueOf(read)
            ?.version.paidMonths.map((month) => toIsoTime(month.startsAt))
            .toArray();
        expect(starts).toEqual([
            '2027-01-30T23:30:00.000Z',
            '2027-02-27T23:30:00.000Z',
            '2027-03-30T22:30:00.000Z',
            '2027-04-29T22:30:00.000Z',
        ]);
    });

    it('charges a month once when it is read twice at once', async () => {
        const test = await joinedMembership();
        test.clock.advanceBy(TRIAL);

        const first = test.membership.membership();
        const now = test.clock.now();
        const second = test.membership.isMemberAt(now);
        await Promise.all([first, second]);

        const charged = await paymentsMade(test);
        expect(charged).toHaveLength(1);
    });

    it('retries a refused month at the next read, keeping the benefits meanwhile', async () => {
        const test = await joinedMembership();
        test.payments.refuseNextCharge();
        test.clock.advanceBy(TRIAL);

        const read = await test.membership.membership();
        const now = test.clock.now();
        const isMember = await test.membership.isMemberAt(now);
        const retried = await stateOf(test);

        const snapshot = valueOf(read);
        const retriesEnd = now.plus(THREE_DAYS);
        const charged = await paymentsMade(test);
        expect(snapshot).toMatchObject({
            state: MembershipState.RenewalRetrying,
            benefitsEndAt: retriesEnd,
            renewsAt: null,
        });
        expect(isMember).toEqual({ isOk: true, value: true });
        expect(retried).toBe(MembershipState.Active);
        expect(charged).toEqual([`1500 ${PaymentPurpose.Membership}`]);
    });

    it('ends the membership when no retry is charged within 3 days', async () => {
        const test = await joinedMembership();
        await test.payments.removeCard(DEMO_CARD);
        test.clock.advanceBy(TRIAL);
        const retrying = await stateOf(test);
        test.clock.advanceBy(THREE_DAYS);

        const state = await stateOf(test);
        const now = test.clock.now();
        const isMember = await test.membership.isMemberAt(now);

        expect(retrying).toBe(MembershipState.RenewalRetrying);
        expect(state).toBe(MembershipState.RenewalRefused);
        expect(isMember).toEqual({ isOk: true, value: false });
    });

    it('charges no month once the retries are over', async () => {
        const test = await joinedMembership();
        await test.payments.removeCard(DEMO_CARD);
        test.clock.advanceBy(TRIAL);
        test.clock.advanceBy(FORTY_DAYS);

        const state = await stateOf(test);

        const charged = await paymentsMade(test);
        expect(state).toBe(MembershipState.RenewalRefused);
        expect(charged).toEqual([]);
    });
});

describe('the Membership fake: cancelling', () => {
    it('keeps the benefits to the end of the paid month', async () => {
        const test = await joinedMembership();
        test.clock.advanceBy(TRIAL);
        test.clock.advanceBy(ONE_DAY);

        const cancelled = await test.membership.cancel();

        const snapshot = valueOf(cancelled);
        const secondMonth = toCount(1);
        const monthEnd = snapshot.membership.monthStartsAt(secondMonth);
        expect(snapshot).toMatchObject({
            state: MembershipState.Cancelled,
            benefitsEndAt: monthEnd,
            renewsAt: null,
        });
    });

    it('keeps the benefits to the end of the trial when cancelled during it', async () => {
        const test = await joinedMembership();

        const cancelled = await test.membership.cancel();

        const snapshot = valueOf(cancelled);
        const trialEnd = snapshot.membership.trialEndsAt();
        expect(snapshot.benefitsEndAt).toEqual(trialEnd);
    });

    it('charges nothing after a cancellation, and the benefits then end', async () => {
        const test = await joinedMembership();
        await test.membership.cancel();
        test.clock.advanceBy(TRIAL);

        const state = await stateOf(test);
        const now = test.clock.now();
        const isMember = await test.membership.isMemberAt(now);

        const charged = await paymentsMade(test);
        expect(state).toBe(MembershipState.Ended);
        expect(isMember).toEqual({ isOk: true, value: false });
        expect(charged).toEqual([]);
    });

    it('stops retrying a refused month once cancelled, ending the benefits', async () => {
        const test = await joinedMembership();
        await test.payments.removeCard(DEMO_CARD);
        test.clock.advanceBy(TRIAL);
        await test.membership.membership();

        const cancelled = await test.membership.cancel();

        const charged = await paymentsMade(test);
        expect(valueOf(cancelled).state).toBe(MembershipState.Ended);
        expect(charged).toEqual([]);
    });

    it('refuses to cancel twice', async () => {
        const { membership } = await joinedMembership();
        await membership.cancel();

        const again = await membership.cancel();

        expect(again).toEqual({ isOk: false, code: MembershipFailure.AlreadyCancelled });
    });

    it('refuses to cancel with no membership', async () => {
        const { membership } = await testMembership();

        const cancelled = await membership.cancel();

        expect(cancelled).toEqual({ isOk: false, code: MembershipFailure.NotMember });
    });

    it('refuses to cancel a membership that is over', async () => {
        const test = await joinedMembership();
        await test.membership.cancel();
        test.clock.advanceBy(TRIAL);

        const cancelled = await test.membership.cancel();

        expect(cancelled).toEqual({ isOk: false, code: MembershipFailure.NotMember });
    });
});

describe('the Membership fake: whether a customer is a member', () => {
    it('makes a customer a member from joining', async () => {
        const test = await joinedMembership();

        const now = test.clock.now();
        const isMember = await test.membership.isMemberAt(now);

        expect(isMember).toEqual({ isOk: true, value: true });
    });

    it('does not make a customer who never joined a member', async () => {
        const test = await testMembership();

        const now = test.clock.now();
        const isMember = await test.membership.isMemberAt(now);

        expect(isMember).toEqual({ isOk: true, value: false });
    });

    it('does not make a member of a moment before joining', async () => {
        const test = await testMembership();
        const before = test.clock.now();
        test.clock.advanceBy(ONE_MINUTE);
        await test.membership.join(JOIN_WITH_DEMO_CARD);

        const isMember = await test.membership.isMemberAt(before);

        expect(isMember).toEqual({ isOk: true, value: false });
    });

    it('tells other fakes, with no one signed in', async () => {
        const test = await joinedMembership();
        await signOut(test);

        const now = test.clock.now();
        const isMember = await test.membership.isCustomerMemberAt(DEMO_CUSTOMER_ID, now);

        expect(isMember).toBe(true);
    });
});

/** A call of the port, made for a test. */
type Call = (test: ITestMembership) => Promise<Result<unknown, FailureCode>>;

/** Each call of the port, by name. */
const CALLS: readonly (readonly [string, Call])[] = [
    ['membership', (test): Promise<Result<unknown, FailureCode>> => test.membership.membership()],
    [
        'join',
        (test): Promise<Result<unknown, FailureCode>> => test.membership.join(JOIN_WITH_DEMO_CARD),
    ],
    ['cancel', (test): Promise<Result<unknown, FailureCode>> => test.membership.cancel()],
    [
        'isMemberAt',
        (test): Promise<Result<unknown, FailureCode>> => {
            const now = test.clock.now();
            return test.membership.isMemberAt(now);
        },
    ],
];

describe('the Membership fake: every call', () => {
    it.each(CALLS)('fails with session.ended when no one is signed in: %s', async (_, call) => {
        const test = await testMembership();
        await signOut(test);

        const result = await call(test);

        expect(result).toEqual({ isOk: false, code: 'session.ended' });
    });

    it.each(CALLS)('fails the next call when Demo says so: %s', async (_, call) => {
        const test = await testMembership();
        test.backend.failNextCall();

        const failed = await call(test);
        const answered = await test.membership.membership();

        expect(failed).toEqual({ isOk: false, code: NetworkFailure.Unavailable });
        expect(answered.isOk).toBe(true);
    });
});

describe('the Membership fake: storage', () => {
    it('keeps the membership across a restart, renewing on the clock meanwhile', async () => {
        const first = await joinedMembership();
        await first.backend.close();
        const closedAt = first.clock.now();
        const clock = new ManualClock(closedAt);
        clock.advanceBy(TRIAL);

        const second = await testMembership(first.factory, clock);
        const state = await stateOf(second);

        expect(state).toBe(MembershipState.Active);
    });

    it('forgets every membership at a reset', async () => {
        const test = await joinedMembership();

        await test.backend.reset();
        await signIn(test);

        const read = await test.membership.membership();
        expect(read).toEqual({ isOk: true, value: undefined });
    });
});
