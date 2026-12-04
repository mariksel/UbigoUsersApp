import { List } from 'immutable';
import { describe, expect, it } from 'vitest';

import { toCustomerId } from '../account/customer-id';
import { toCardId } from '../payments/card-id';
import { toPaymentId } from '../payments/payment-id';
import { toCount } from '../system/math/math';
import { toMoney } from '../system/money/numbers';
import { Duration } from '../system/time/duration';
import { Instant } from '../system/time/instant';
import { plusCalendarMonths, plusTiraneCalendarMonths } from '../system/time/calendar-months';
import { Membership } from './membership';
import { toMembershipId } from './membership-id';
import {
    benefitsEndAt,
    isMemberAt,
    isOverAt,
    membershipStateAt,
    monthsDue,
    nextMonthStartsAt,
    retriesEndAt,
} from './membership-periods';
import { MembershipState } from './membership-state';
import {
    hasFreeBaseDelivery,
    MEMBER_FREE_DELIVERY_ABOVE,
    MEMBERSHIP_MONTHLY_PRICE,
    MEMBERSHIP_RENEWAL_RETRY,
} from './membership-terms';
import { MembershipVersion } from './membership-version';
import type { IPaidMonth } from './paid-month';

/** A moment from its ISO-8601 UTC text. */
function at(iso: string): Instant {
    const epochMilliseconds = Date.parse(iso);
    return Instant.ofEpochMilliseconds(epochMilliseconds);
}

const JOINED = at('2026-12-03T12:00:00.000Z');
const TRIAL_END = at('2026-12-17T12:00:00.000Z');
const SECOND_MONTH = at('2027-01-17T12:00:00.000Z');
const THIRD_MONTH = at('2027-02-17T12:00:00.000Z');
const ONE_MINUTE = Duration.ofMinutes(1);
const THREE_DAYS = Duration.ofMinutes(3 * 24 * 60);
const SECOND_MONTH_RETRIES_END = at('2027-01-20T12:00:00.000Z');
const THIRD_INDEX = toCount(2);
const AFTER_TRIAL_END = TRIAL_END.plus(ONE_MINUTE);
const BEFORE_SECOND_MONTH = SECOND_MONTH.minus(ONE_MINUTE);
const BEFORE_RETRIES_END = SECOND_MONTH_RETRIES_END.minus(ONE_MINUTE);

const MEMBERSHIP = Membership.create({
    id: toMembershipId('membership-1'),
    customerId: toCustomerId('customer-1'),
    cardId: toCardId('card-1'),
    joinedAt: JOINED,
    hasTrial: true,
});

const LATER_MEMBERSHIP = Membership.create({
    id: toMembershipId('membership-2'),
    customerId: toCustomerId('customer-1'),
    cardId: toCardId('card-1'),
    joinedAt: JOINED,
    hasTrial: false,
});

const NEW_VERSION = MembershipVersion.create({
    paidMonths: List(),
    unpaidMonthAt: null,
    cancelledAt: null,
});

/** A month paid at its start. */
const paid = (startsAt: Instant, index = 1): IPaidMonth => ({
    startsAt,
    paymentId: toPaymentId(`payment-${index}`),
});

const FIRST_MONTH = paid(TRIAL_END);
const FIRST_PAID = NEW_VERSION.withPaidMonth(FIRST_MONTH);
const SECOND_UNPAID = FIRST_PAID.withUnpaidMonth(SECOND_MONTH);
const CANCELLED_AFTER_TRIAL = FIRST_PAID.cancelled(AFTER_TRIAL_END);
const CANCELLED_AT_TRIAL_END = FIRST_PAID.cancelled(TRIAL_END);

describe('the membership terms', () => {
    it('costs 1,500 ALL a month', () => {
        expect(MEMBERSHIP_MONTHLY_PRICE).toBe(1500);
    });

    it('retries a refused month for 3 days', () => {
        expect(MEMBERSHIP_RENEWAL_RETRY).toEqual(THREE_DAYS);
    });

    it.each([
        [true, 701, true],
        [true, 700, false],
        [false, 5000, false],
    ])('a member %s with food of %s has free base delivery: %s', (isMember, food, isFree) => {
        const foodTotal = toMoney(food);

        const isFreeDelivery = hasFreeBaseDelivery(isMember, foodTotal);

        expect(isFreeDelivery).toBe(isFree);
        expect(MEMBER_FREE_DELIVERY_ABOVE).toBe(700);
    });
});

describe('calendar months', () => {
    it.each([
        ['2026-12-17T12:00:00.000Z', 1, '2027-01-17T12:00:00.000Z'],
        ['2026-12-17T12:00:00.000Z', 14, '2028-02-17T12:00:00.000Z'],
        ['2027-01-31T08:30:00.000Z', 1, '2027-02-28T08:30:00.000Z'],
        ['2028-01-31T08:30:00.000Z', 1, '2028-02-29T08:30:00.000Z'],
        ['2027-01-31T08:30:00.000Z', 2, '2027-03-31T08:30:00.000Z'],
        ['2027-03-31T23:59:00.000Z', 1, '2027-04-30T23:59:00.000Z'],
        ['2099-12-31T00:00:00.000Z', 2, '2100-02-28T00:00:00.000Z'],
        ['2026-12-17T12:00:00.000Z', 0, '2026-12-17T12:00:00.000Z'],
    ])('takes %s on by %s months to %s', (start, months, expected) => {
        const from = at(start);
        const count = toCount(months);

        const later = plusCalendarMonths(from, count);

        const expectedMoment = at(expected);
        expect(later).toEqual(expectedMoment);
    });
});

describe('calendar months in Tirana (U222)', () => {
    it.each([
        ['2027-01-30T23:30:00.000Z', 1, '2027-02-27T23:30:00.000Z'],
        ['2027-01-30T23:30:00.000Z', 2, '2027-03-30T22:30:00.000Z'],
        ['2027-01-30T23:30:00.000Z', 3, '2027-04-29T22:30:00.000Z'],
        ['2028-01-30T23:30:00.000Z', 1, '2028-02-28T23:30:00.000Z'],
        ['2027-03-30T22:30:00.000Z', 1, '2027-04-29T22:30:00.000Z'],
        ['2027-10-31T00:15:00.000Z', 1, '2027-11-30T01:15:00.000Z'],
    ])('takes %s on by %s months to %s', (start, months, expected) => {
        const from = at(start);
        const count = toCount(months);

        const later = plusTiraneCalendarMonths(from, count);

        const expectedMoment = at(expected);
        expect(later).toEqual(expectedMoment);
    });
});

describe('a membership', () => {
    it.each([
        [0, '2027-01-30T23:30:00.000Z'],
        [1, '2027-02-27T23:30:00.000Z'],
        [2, '2027-03-30T22:30:00.000Z'],
        [3, '2027-04-29T22:30:00.000Z'],
    ])(
        'joined on 31 January in Tirana, starts month %s on its day or the last (U222)',
        (index, expected) => {
            const joined = Membership.create({
                id: toMembershipId('membership-3'),
                customerId: toCustomerId('customer-1'),
                cardId: toCardId('card-1'),
                joinedAt: at('2027-01-30T23:30:00.000Z'),
                hasTrial: false,
            });
            const count = toCount(index);

            const startsAt = joined.monthStartsAt(count);

            const expectedMoment = at(expected);
            expect(startsAt).toEqual(expectedMoment);
        },
    );

    it('ends its free trial 14 days after joining', () => {
        const trialEnd = MEMBERSHIP.trialEndsAt();

        expect(trialEnd).toEqual(TRIAL_END);
    });

    it('with no trial starts its first paid month on joining', () => {
        const index = toCount(0);

        const first = LATER_MEMBERSHIP.monthStartsAt(index);

        expect(first).toEqual(JOINED);
    });

    it('starts each paid month a calendar month after the one before', () => {
        const third = MEMBERSHIP.monthStartsAt(THIRD_INDEX);

        expect(third).toEqual(THIRD_MONTH);
    });

    it('adds a paid month to a new version, leaving the old one', () => {
        expect(FIRST_PAID.paidMonths.size).toBe(1);
        expect(NEW_VERSION.paidMonths.size).toBe(0);
    });

    it('makes an unpaid month paid once a retry is charged', () => {
        const second = paid(SECOND_MONTH, 2);

        const retried = SECOND_UNPAID.withPaidMonth(second);

        expect(retried.unpaidMonthAt).toBeNull();
        expect(retried.paidMonths.size).toBe(2);
    });

    it('keeps an unpaid month when cancelled', () => {
        const cancelled = SECOND_UNPAID.cancelled(SECOND_MONTH);

        expect(cancelled.unpaidMonthAt).toEqual(SECOND_MONTH);
        expect(cancelled.cancelledAt).toEqual(SECOND_MONTH);
    });
});

describe('the months due', () => {
    it('charges nothing during the trial', () => {
        const due = monthsDue(MEMBERSHIP, NEW_VERSION, JOINED);

        expect(due.size).toBe(0);
    });

    it('charges the first month when the trial ends', () => {
        const due = monthsDue(MEMBERSHIP, NEW_VERSION, TRIAL_END);

        expect([...due]).toEqual([TRIAL_END]);
    });

    it('charges a membership with no trial its first month on joining', () => {
        const due = monthsDue(LATER_MEMBERSHIP, NEW_VERSION, JOINED);

        expect([...due]).toEqual([JOINED]);
    });

    it('charges every month due since the last read, oldest first', () => {
        const due = monthsDue(MEMBERSHIP, NEW_VERSION, THIRD_MONTH);

        expect([...due]).toEqual([TRIAL_END, SECOND_MONTH, THIRD_MONTH]);
    });

    it('charges only the months not yet paid', () => {
        const due = monthsDue(MEMBERSHIP, FIRST_PAID, SECOND_MONTH);

        expect([...due]).toEqual([SECOND_MONTH]);
    });

    it('charges no month starting after a cancellation', () => {
        const due = monthsDue(MEMBERSHIP, CANCELLED_AFTER_TRIAL, THIRD_MONTH);

        expect(due.size).toBe(0);
    });

    it('retries an unpaid month until 3 days after its start', () => {
        const due = monthsDue(MEMBERSHIP, SECOND_UNPAID, BEFORE_RETRIES_END);

        expect([...due]).toEqual([SECOND_MONTH]);
    });

    it('charges no month once the retries are over', () => {
        const due = monthsDue(MEMBERSHIP, SECOND_UNPAID, SECOND_MONTH_RETRIES_END);

        expect(due.size).toBe(0);
    });

    it('does not retry an unpaid month once cancelled', () => {
        const cancelled = SECOND_UNPAID.cancelled(SECOND_MONTH);

        const due = monthsDue(MEMBERSHIP, cancelled, SECOND_MONTH);

        expect(due.size).toBe(0);
    });

    it('next charges the month after the last one paid', () => {
        const next = nextMonthStartsAt(MEMBERSHIP, FIRST_PAID);

        expect(next).toEqual(SECOND_MONTH);
    });

    it('stops retrying 3 days after the unpaid month starts', () => {
        const end = retriesEndAt(SECOND_MONTH);

        expect(end).toEqual(SECOND_MONTH_RETRIES_END);
    });
});

describe('the benefits and the state', () => {
    it('go on with no end while the membership renews', () => {
        const endsAt = benefitsEndAt(MEMBERSHIP, FIRST_PAID);

        expect(endsAt).toBeNull();
    });

    it('last to the end of the paid month a membership was cancelled in', () => {
        const cancelled = FIRST_PAID.cancelled(BEFORE_SECOND_MONTH);

        const endsAt = benefitsEndAt(MEMBERSHIP, cancelled);

        expect(endsAt).toEqual(SECOND_MONTH);
    });

    it('last to the end of the trial when cancelled during it', () => {
        const cancelled = NEW_VERSION.cancelled(JOINED);

        const endsAt = benefitsEndAt(MEMBERSHIP, cancelled);

        expect(endsAt).toEqual(TRIAL_END);
    });

    it('last while an unpaid month is retried', () => {
        const endsAt = benefitsEndAt(MEMBERSHIP, SECOND_UNPAID);

        expect(endsAt).toEqual(SECOND_MONTH_RETRIES_END);
    });

    it.each([
        ['before joining', JOINED.minus(ONE_MINUTE), false],
        ['on joining', JOINED, true],
        ['to the last moment of the period', BEFORE_SECOND_MONTH, true],
        ['at the end of the period', SECOND_MONTH, false],
    ])('make a cancelled customer a member %s: %s', (_, moment, isExpected) => {
        const isMember = isMemberAt(MEMBERSHIP, CANCELLED_AFTER_TRIAL, moment);

        expect(isMember).toBe(isExpected);
    });

    it.each([
        ['while retrying', BEFORE_RETRIES_END, true],
        ['once the retries are over', SECOND_MONTH_RETRIES_END, false],
    ])('make a customer with a month unpaid a member %s: %s', (_, moment, isExpected) => {
        const isMember = isMemberAt(MEMBERSHIP, SECOND_UNPAID, moment);

        expect(isMember).toBe(isExpected);
    });

    it('make a renewing customer a member long after', () => {
        const isMember = isMemberAt(MEMBERSHIP, FIRST_PAID, THIRD_MONTH);

        expect(isMember).toBe(true);
    });

    it.each([
        ['in the trial', NEW_VERSION, JOINED, MembershipState.Trial],
        ['in a paid month', FIRST_PAID, TRIAL_END, MembershipState.Active],
        ['cancelled', CANCELLED_AT_TRIAL_END, TRIAL_END, MembershipState.Cancelled],
        ['after it ends', CANCELLED_AT_TRIAL_END, SECOND_MONTH, MembershipState.Ended],
        ['retrying', SECOND_UNPAID, SECOND_MONTH, MembershipState.RenewalRetrying],
        [
            'after the retries',
            SECOND_UNPAID,
            SECOND_MONTH_RETRIES_END,
            MembershipState.RenewalRefused,
        ],
    ])('stand %s as %s', (_, version, now, expected) => {
        const state = membershipStateAt(MEMBERSHIP, version, now);

        expect(state).toBe(expected);
    });

    it.each([
        ['renewing', FIRST_PAID, THIRD_MONTH, false],
        ['retrying', SECOND_UNPAID, SECOND_MONTH, false],
        ['ended', CANCELLED_AT_TRIAL_END, SECOND_MONTH, true],
        ['refused', SECOND_UNPAID, SECOND_MONTH_RETRIES_END, true],
    ])('is over when %s: %s', (_, version, now, isExpected) => {
        const isOver = isOverAt(MEMBERSHIP, version, now);

        expect(isOver).toBe(isExpected);
    });
});
