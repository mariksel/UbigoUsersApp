import { OrderedMap } from 'immutable';
import { describe, expect, it } from 'vitest';

import { CreditGrant } from '../../domain/credits/credit-grant';
import { toCreditGrantId } from '../../domain/credits/credit-grant-id';
import { CreditLedger } from '../../domain/credits/credit-ledger';
import { CreditSource } from '../../domain/credits/credit-source';
import { daysOf } from '../../domain/credits/credit-expiry';
import type { CreditSpendId } from '../../domain/credits/credit-spend-id';
import type { CreditSpend } from '../../domain/credits/credit-spend';
import { GroupOrder } from '../../domain/group-orders/group-order';
import { GroupOrderStatus } from '../../domain/group-orders/group-order-status';
import {
    FRIEND,
    HOST,
    NEW_GROUP_ORDER,
    STARTED_AT,
} from '../../domain/group-orders/group-orders.testing';
import type { Membership } from '../../domain/membership/membership';
import type { MembershipVersion } from '../../domain/membership/membership-version';
import { NotificationEvent } from '../../domain/notifications/notification-event';
import { RefundMethod } from '../../domain/problem-reports/refund-method';
import { WRONG_REPORT } from '../../domain/problem-reports/problem-reports.testing';
import { toOrderId } from '../../domain/system/ids/order-id';
import { toMoney } from '../../domain/system/money/numbers';
import { Duration } from '../../domain/system/time/duration';
import { Instant } from '../../domain/system/time/instant';
import { fromPersistedMembership } from '../membership/memberships-store';
import type { IPersistedPaidMonth } from '../membership/persisted-membership';
import { MEMBERSHIP_SCHEMA_VERSION } from '../membership/persisted-membership';
import { toIsoTime } from '../system/time/iso-time';
import type { INewsWindow } from './news-rules';
import { creditNews, groupNews, membershipNews, reportNews, TRIAL_REMINDER } from './news-rules';

const EARNED_EPOCH_MILLISECONDS = Date.UTC(2026, 0, 10, 9);
const EARNED_AT = Instant.ofEpochMilliseconds(EARNED_EPOCH_MILLISECONDS);
const MINUTE = Duration.ofMinutes(1);

/** A window of one minute around a moment: from just before it to just after. */
const around = (moment: Instant): INewsWindow => ({
    after: moment.minus(MINUTE),
    upTo: moment.plus(MINUTE),
});

/** A ledger holding one grant of 500 ALL earned at {@link EARNED_AT}, with some of it left. */
function ledgerWith(remaining: number): CreditLedger {
    const earned = CreditGrant.createNew({
        id: toCreditGrantId('grant-1'),
        idempotencyKey: null,
        source: CreditSource.SupportGoodwill,
        amount: toMoney(500),
        earnedAt: EARNED_AT,
    });
    const left = toMoney(remaining);
    const grant = CreditGrant.create({
        id: earned.id,
        idempotencyKey: earned.idempotencyKey,
        source: earned.source,
        amount: earned.amount,
        earnedAt: earned.earnedAt,
        expiresAt: earned.expiresAt,
        remaining: left,
    });
    const empty = CreditLedger.empty(HOST.customerId);
    return CreditLedger.create({
        customerId: empty.customerId,
        grants: OrderedMap([[grant.id, grant]]),
        spends: OrderedMap<CreditSpendId, CreditSpend>(),
    });
}

describe('credit news', () => {
    it('tells credits received when the grant was earned in the window', () => {
        const ledger = ledgerWith(500);
        const window = around(EARNED_AT);

        const news = creditNews(ledger, window);

        expect(news).toMatchObject([
            {
                id: 'creditsReceived-grant-1',
                event: NotificationEvent.CreditsReceived,
                receivedAt: EARNED_AT,
                amount: 500,
            },
        ]);
    });

    it.each([30, 7])('reminds %i days before the credits left expire', (days) => {
        const ledger = ledgerWith(200);
        const grant = ledger.grants.first();
        const expiresAt = grant?.expiresAt ?? EARNED_AT;
        const reminder = daysOf(days);
        const moment = expiresAt.minus(reminder);
        const window = around(moment);

        const news = creditNews(ledger, window);

        expect(news).toMatchObject([
            {
                id: `creditsExpiring-grant-1-${days}`,
                event: NotificationEvent.CreditsExpiring,
                receivedAt: moment,
                amount: 200,
                dueAt: expiresAt,
            },
        ]);
    });

    it('does not remind of a grant spent in full', () => {
        const ledger = ledgerWith(0);
        const expiresAt = ledger.grants.first()?.expiresAt ?? EARNED_AT;
        const reminder = daysOf(7);
        const moment = expiresAt.minus(reminder);
        const window = around(moment);

        const news = creditNews(ledger, window);

        expect(news).toEqual([]);
    });

    it('tells nothing outside the window', () => {
        const ledger = ledgerWith(500);
        const aDay = daysOf(1);
        const later = EARNED_AT.plus(aDay);
        const window = around(later);

        const news = creditNews(ledger, window);

        expect(news).toEqual([]);
    });
});

const JOINED_EPOCH_MILLISECONDS = Date.UTC(2026, 0, 1, 9);
const JOINED_AT = Instant.ofEpochMilliseconds(JOINED_EPOCH_MILLISECONDS);

interface IMembershipState {
    readonly hasTrial?: boolean;
    readonly paidMonths?: readonly IPersistedPaidMonth[];
    readonly unpaidMonthAt?: Instant;
    readonly cancelledAt?: Instant;
}

/** A membership joined at {@link JOINED_AT}, as the Membership fake keeps it. */
function membershipOf(state: IMembershipState = {}): {
    membership: Membership;
    version: MembershipVersion;
} {
    return fromPersistedMembership({
        schemaVersion: MEMBERSHIP_SCHEMA_VERSION,
        customerId: 'host',
        membershipId: 'membership-1',
        idempotencyKey: 'key-1',
        cardId: 'card-1',
        joinedAt: toIsoTime(JOINED_AT),
        hasTrial: state.hasTrial ?? true,
        paidMonths: state.paidMonths ?? [],
        unpaidMonthAt: state.unpaidMonthAt === undefined ? null : toIsoTime(state.unpaidMonthAt),
        cancelledAt: state.cancelledAt === undefined ? null : toIsoTime(state.cancelledAt),
    });
}

/** The first month after the trial, paid at its start. */
const paidAt = (startsAt: Instant): readonly IPersistedPaidMonth[] => [
    { startsAt: toIsoTime(startsAt), paymentId: 'payment-1' },
];

const TRIAL_END = membershipOf().membership.trialEndsAt();
const AN_HOUR_BEFORE = Duration.ofMinutes(60);

describe('membership news', () => {
    it('tells the trial ends in 2 days, 2 days before it does', () => {
        const { membership, version } = membershipOf();
        const moment = TRIAL_END.minus(TRIAL_REMINDER);
        const window = around(moment);

        const news = membershipNews(membership, version, window);

        expect(news).toMatchObject([
            {
                id: 'trialEnding-membership-1',
                event: NotificationEvent.TrialEnding,
                receivedAt: moment,
                dueAt: TRIAL_END,
            },
        ]);
    });

    it('tells no trial ending once the member has cancelled', () => {
        const moment = TRIAL_END.minus(TRIAL_REMINDER);
        const cancelledAt = moment.minus(AN_HOUR_BEFORE);
        const { membership, version } = membershipOf({ cancelledAt });
        const window = around(moment);

        const news = membershipNews(membership, version, window);

        expect(news).toEqual([]);
    });

    it('tells the trial ending when the member cancels only after the reminder', () => {
        const moment = TRIAL_END.minus(TRIAL_REMINDER);
        const cancelledAt = moment.plus(AN_HOUR_BEFORE);
        const { membership, version } = membershipOf({ cancelledAt });
        const window = around(moment);

        const news = membershipNews(membership, version, window);
        const events = news.map((notification) => notification.event);

        expect(events).toEqual([NotificationEvent.TrialEnding]);
    });

    it('tells no trial ending for a membership with no trial', () => {
        const { membership, version } = membershipOf({ hasTrial: false });
        const trialLength = daysOf(12);
        const moment = JOINED_AT.plus(trialLength);
        const window = around(moment);

        const news = membershipNews(membership, version, window);

        expect(news).toEqual([]);
    });

    it('tells a month charged at its start as a renewal', () => {
        const paidMonths = paidAt(TRIAL_END);
        const { membership, version } = membershipOf({ paidMonths });
        const window = around(TRIAL_END);

        const news = membershipNews(membership, version, window);

        expect(news).toMatchObject([
            {
                id: 'renewalCharged-payment-1',
                event: NotificationEvent.RenewalCharged,
                receivedAt: TRIAL_END,
                amount: 1500,
            },
        ]);
    });

    it('tells a month charged on a retry, days after its start, as of the read', () => {
        const paidMonths = paidAt(TRIAL_END);
        const { membership, version } = membershipOf({ paidMonths });
        const twoDays = daysOf(2);
        const read = TRIAL_END.plus(twoDays);
        const window = around(read);

        const news = membershipNews(membership, version, window);

        expect(news).toMatchObject([
            { event: NotificationEvent.RenewalCharged, receivedAt: window.upTo },
        ]);
    });

    it('does not tell the month charged on joining as a renewal', () => {
        const paidMonths = paidAt(JOINED_AT);
        const { membership, version } = membershipOf({ hasTrial: false, paidMonths });
        const window = around(JOINED_AT);

        const news = membershipNews(membership, version, window);

        expect(news).toEqual([]);
    });

    it('tells a renewal the card refused', () => {
        const { membership, version } = membershipOf({ unpaidMonthAt: TRIAL_END });
        const window = around(TRIAL_END);

        const news = membershipNews(membership, version, window);

        expect(news).toMatchObject([
            {
                id: 'renewalRefused-membership-1-0',
                event: NotificationEvent.RenewalRefused,
                receivedAt: TRIAL_END,
            },
        ]);
    });
});

describe('problem report news', () => {
    it('tells the refund, with its amount and method, when it was given in the window', () => {
        const amount = toMoney(400);
        const reviewed = WRONG_REPORT.withRefundAmount(amount);
        const report = reviewed.isOk ? reviewed.value : WRONG_REPORT;
        const refundedAt = report.reportedAt.plus(MINUTE);
        const refunded = report.refunded(refundedAt);
        const window = around(refundedAt);

        const news = reportNews(refunded, window);

        expect(news).toMatchObject([
            {
                id: 'problemRefunded-report-1',
                event: NotificationEvent.ProblemRefunded,
                orderId: 'order-1',
                amount: 400,
                refundMethod: RefundMethod.Credits,
            },
        ]);
    });

    it('tells nothing while the report awaits review', () => {
        const window = around(WRONG_REPORT.reportedAt);
        const news = reportNews(WRONG_REPORT, window);

        expect(news).toEqual([]);
    });
});

const JOIN_AT = STARTED_AT.plus(MINUTE);
const ORDER_ID = toOrderId('order-1');

/** The host's group order with the friend joined, open or placed. */
function groupWithFriend(status: GroupOrderStatus): GroupOrder {
    const friend = { ...FRIEND, joinedAt: JOIN_AT };
    return GroupOrder.create({
        id: NEW_GROUP_ORDER.id,
        joinToken: NEW_GROUP_ORDER.joinToken,
        hostId: NEW_GROUP_ORDER.hostId,
        startedAt: NEW_GROUP_ORDER.startedAt,
        members: NEW_GROUP_ORDER.members.push(friend),
        restaurants: NEW_GROUP_ORDER.restaurants,
        lines: NEW_GROUP_ORDER.lines,
        status,
        orderId: status === GroupOrderStatus.Placed ? ORDER_ID : null,
    });
}

describe('group order news', () => {
    it('tells the host of a friend who joined, by their place in the group', () => {
        const groupOrder = groupWithFriend(GroupOrderStatus.Open);
        const window = around(JOIN_AT);

        const news = groupNews(groupOrder, HOST.customerId, undefined, window);

        expect(news).toMatchObject([
            {
                id: 'friendJoined-group-1-1',
                event: NotificationEvent.FriendJoined,
                receivedAt: JOIN_AT,
                personName: null,
                groupOrderId: 'group-1',
            },
        ]);
    });

    it("tells the friend the host placed it, with the host's name", () => {
        const groupOrder = groupWithFriend(GroupOrderStatus.Placed);
        const placedAt = JOIN_AT.plus(MINUTE);
        const window = around(placedAt);

        const news = groupNews(groupOrder, FRIEND.customerId, placedAt, window);

        expect(news).toMatchObject([
            {
                id: 'groupOrderPlaced-group-1',
                event: NotificationEvent.GroupOrderPlaced,
                orderId: ORDER_ID,
                personName: 'Arta',
            },
        ]);
    });

    it('tells the friend nothing while the group order is open', () => {
        const groupOrder = groupWithFriend(GroupOrderStatus.Open);
        const window = around(JOIN_AT);

        const news = groupNews(groupOrder, FRIEND.customerId, JOIN_AT, window);

        expect(news).toEqual([]);
    });

    it('tells nothing to someone not in it', () => {
        const window = around(JOIN_AT);
        const news = groupNews(NEW_GROUP_ORDER, FRIEND.customerId, JOIN_AT, window);

        expect(news).toEqual([]);
    });
});
