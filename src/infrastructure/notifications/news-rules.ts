import type { CreditLedger } from '../../domain/credits/credit-ledger';
import type { CreditGrant } from '../../domain/credits/credit-grant';
import { EXPIRY_REMINDER_DAYS } from '../../domain/credits/credit-expiry';
import type { GroupOrder } from '../../domain/group-orders/group-order';
import { GroupOrderStatus } from '../../domain/group-orders/group-order-status';
import type { Membership } from '../../domain/membership/membership';
import {
    MEMBERSHIP_MONTHLY_PRICE,
    MEMBERSHIP_RENEWAL_RETRY,
} from '../../domain/membership/membership-terms';
import type { MembershipVersion } from '../../domain/membership/membership-version';
import type { Notification } from '../../domain/notifications/notification';
import { NotificationEvent } from '../../domain/notifications/notification-event';
import { toNotificationId } from '../../domain/notifications/notification-id';
import type { ProblemReport } from '../../domain/problem-reports/problem-report';
import { Duration } from '../../domain/system/time/duration';
import type { Instant } from '../../domain/system/time/instant';
import { newNotification } from './notification-rules';

/**
 * The fake push service's rules for the news it finds by reading the backend's state rather than
 * being told of a change: credits received and expiring, the membership's trial ending and its
 * renewals, a problem report's refund, and group orders (FND-100, answering U192). Each rule
 * gives what happened within a window of time, so the push service tells each piece of news once,
 * when it comes into a window it reads.
 */

/** A customer, as a group order names its members; Notifications does not use Account. */
type MemberId = GroupOrder['hostId'];

/** The time a read covers: after one moment, up to and including another. */
export interface INewsWindow {
    /** The moment the last read covered up to, not included. */
    readonly after: Instant;
    /** The moment this read covers up to, included: now. */
    readonly upTo: Instant;
}

const MINUTES_PER_DAY = 1440;
const TRIAL_REMINDER_DAYS = 2;

/** How long before the trial ends the customer is told it ends: 2 days (U192). */
export const TRIAL_REMINDER = Duration.ofMinutes(TRIAL_REMINDER_DAYS * MINUTES_PER_DAY);

/** Whether a moment falls in a window. */
export const isIn = (moment: Instant, window: INewsWindow): boolean =>
    moment.isAfter(window.after) && !moment.isAfter(window.upTo);

/** A grant's credits received, when it was earned in the window (FND-66). */
function receivedNews(grant: CreditGrant, window: INewsWindow): readonly Notification[] {
    if (!isIn(grant.earnedAt, window)) {
        return [];
    }
    const event = NotificationEvent.CreditsReceived;
    const notification = newNotification({
        id: toNotificationId(`${event}-${grant.id}`),
        event,
        receivedAt: grant.earnedAt,
        amount: grant.amount,
    });
    return [notification];
}

/**
 * A grant's reminders that it expires, 30 and 7 days before, whose moment came in the window,
 * while it has credits left then (FND-100, answering U169).
 */
function expiringNews(grant: CreditGrant, window: INewsWindow): readonly Notification[] {
    const event = NotificationEvent.CreditsExpiring;
    const moments = grant.reminderMoments().toArray();
    return moments.flatMap((moment, index) => {
        const amount = grant.availableAt(moment);
        if (!isIn(moment, window) || amount <= 0) {
            return [];
        }
        const days = EXPIRY_REMINDER_DAYS[index] ?? index;
        const notification = newNotification({
            id: toNotificationId(`${event}-${grant.id}-${days}`),
            event,
            receivedAt: moment,
            amount,
            dueAt: grant.expiresAt,
        });
        return [notification];
    });
}

/** A customer's credit news in a window: grants received, and reminders of those expiring. */
export function creditNews(ledger: CreditLedger, window: INewsWindow): readonly Notification[] {
    const grants = ledger.grants.valueSeq().toArray();
    return grants.flatMap((grant) => [
        ...receivedNews(grant, window),
        ...expiringNews(grant, window),
    ]);
}

/**
 * The trial's reminder, 2 days before it ends, when that moment came in the window; none once
 * the member has cancelled by then, since the trial then ends with no charge (FND-100, U212).
 */
function trialNews(
    membership: Membership,
    version: MembershipVersion,
    window: INewsWindow,
): readonly Notification[] {
    if (!membership.hasTrial) {
        return [];
    }
    const trialEnd = membership.trialEndsAt();
    const moment = trialEnd.minus(TRIAL_REMINDER);
    const { cancelledAt } = version;
    const wasCancelled = cancelledAt !== null && !cancelledAt.isAfter(moment);
    if (!isIn(moment, window) || wasCancelled) {
        return [];
    }
    const event = NotificationEvent.TrialEnding;
    const notification = newNotification({
        id: toNotificationId(`${event}-${membership.id}`),
        event,
        receivedAt: moment,
        dueAt: trialEnd,
    });
    return [notification];
}

/**
 * The months charged as renewals in the window: every paid month but one charged on joining. A
 * month is charged at its start, or on a retry within 3 days of it (FND-100), so a month that
 * started up to 3 days before the window counts, told as of the window's end; the list keeps one
 * notification per month.
 */
function renewalNews(
    membership: Membership,
    version: MembershipVersion,
    window: INewsWindow,
): readonly Notification[] {
    const event = NotificationEvent.RenewalCharged;
    const retried: INewsWindow = {
        ...window,
        after: window.after.minus(MEMBERSHIP_RENEWAL_RETRY),
    };
    return version.paidMonths
        .filter(
            (month) =>
                month.startsAt.isAfter(membership.joinedAt) && isIn(month.startsAt, retried),
        )
        .map((month) =>
            newNotification({
                id: toNotificationId(`${event}-${month.paymentId}`),
                event,
                receivedAt: isIn(month.startsAt, window) ? month.startsAt : window.upTo,
                amount: MEMBERSHIP_MONTHLY_PRICE,
            }),
        )
        .toArray();
}

/** A renewal the card refused, when its month started in the window (FND-100). */
function refusedNews(
    membership: Membership,
    version: MembershipVersion,
    window: INewsWindow,
): readonly Notification[] {
    const { unpaidMonthAt } = version;
    if (unpaidMonthAt === null || !isIn(unpaidMonthAt, window)) {
        return [];
    }
    const event = NotificationEvent.RenewalRefused;
    const notification = newNotification({
        id: toNotificationId(`${event}-${membership.id}-${version.paidMonths.size}`),
        event,
        receivedAt: unpaidMonthAt,
    });
    return [notification];
}

/**
 * A customer's membership news in a window: the trial ending in 2 days, a renewal charged, and a
 * renewal refused (FND-78, FND-100, answering U192).
 */
export const membershipNews = (
    membership: Membership,
    version: MembershipVersion,
    window: INewsWindow,
): readonly Notification[] => [
    ...trialNews(membership, version, window),
    ...renewalNews(membership, version, window),
    ...refusedNews(membership, version, window),
];

/** A problem report's refund, when it was given in the window, as credits or to the card. */
export function reportNews(report: ProblemReport, window: INewsWindow): readonly Notification[] {
    const { refundedAt, refundAmount } = report;
    if (refundedAt === null || refundAmount === null || !isIn(refundedAt, window)) {
        return [];
    }
    const event = NotificationEvent.ProblemRefunded;
    const notification = newNotification({
        id: toNotificationId(`${event}-${report.id}`),
        event,
        receivedAt: refundedAt,
        orderId: report.orderId,
        amount: refundAmount,
        refundMethod: report.refundMethod,
    });
    return [notification];
}

/** A group order member's first name, or null when they gave none. */
const firstNameOf = (groupOrder: GroupOrder, customerId: MemberId): string | null =>
    groupOrder.members.find((member) => member.customerId === customerId)?.name?.firstName ?? null;

/** The friends who joined a host's group order in the window, each by their place in it. */
function joinedNews(groupOrder: GroupOrder, window: INewsWindow): readonly Notification[] {
    const event = NotificationEvent.FriendJoined;
    return groupOrder.members
        .map((member, index) => ({ member, index }))
        .filter(
            ({ member }) =>
                member.customerId !== groupOrder.hostId && isIn(member.joinedAt, window),
        )
        .map(({ member, index }) =>
            newNotification({
                id: toNotificationId(`${event}-${groupOrder.id}-${index}`),
                event,
                receivedAt: member.joinedAt,
                personName: member.name?.firstName ?? null,
                groupOrderId: groupOrder.id,
            }),
        )
        .toArray();
}

/** The host's placing of a group order a friend is in, when its order was placed in the window. */
function placedNews(
    groupOrder: GroupOrder,
    placedAt: Instant | undefined,
    window: INewsWindow,
): readonly Notification[] {
    const { orderId } = groupOrder;
    const isPlaced = groupOrder.status === GroupOrderStatus.Placed;
    if (!isPlaced || orderId === null || placedAt === undefined || !isIn(placedAt, window)) {
        return [];
    }
    const event = NotificationEvent.GroupOrderPlaced;
    const notification = newNotification({
        id: toNotificationId(`${event}-${groupOrder.id}`),
        event,
        receivedAt: placedAt,
        orderId,
        personName: firstNameOf(groupOrder, groupOrder.hostId),
    });
    return [notification];
}

/**
 * A group order's news for one of its members in a window: the host hears of each friend who
 * joins, and each friend of the host placing it (FND-75, FND-100, answering U192).
 */
export function groupNews(
    groupOrder: GroupOrder,
    customerId: MemberId,
    placedAt: Instant | undefined,
    window: INewsWindow,
): readonly Notification[] {
    if (customerId === groupOrder.hostId) {
        return joinedNews(groupOrder, window);
    }
    return groupOrder.isMember(customerId) ? placedNews(groupOrder, placedAt, window) : [];
}
