import { toGroupOrderId } from '../group-orders/group-order-id';
import { DeclineReason } from '../orders/decline-reason';
import { RefundMethod } from '../problem-reports/refund-method';
import { toConversationId } from '../support/conversation-id';
import { toOrderId } from '../system/ids/order-id';
import type { FieldsOf } from '../system/classes/fields-of';
import { toMoney } from '../system/money/numbers';
import { Duration } from '../system/time/duration';
import { Instant } from '../system/time/instant';
import { Notification } from './notification';
import { NotificationEvent } from './notification-event';
import { toNotificationId } from './notification-id';

/** The order the sample notifications are about. */
export const SAMPLE_ORDER_ID = toOrderId('order-1');
/** The conversation the sample support replies are in. */
export const SAMPLE_CONVERSATION_ID = toConversationId('conversation-1');
/** The group order the sample friend joined. */
export const SAMPLE_GROUP_ORDER_ID = toGroupOrderId('group-1');

const PREPARATION_MINUTES = 20;
const SAMPLE_AMOUNT = 500;
const DUE_IN_DAYS = 7;
const MINUTES_PER_DAY = 1440;
const DUE_AFTER = Duration.ofMinutes(DUE_IN_DAYS * MINUTES_PER_DAY);
/** When the sample credits expire and the sample trial ends: 7 days in, 8 Jan 1970. */
const SAMPLE_DUE_AT = Instant.ofEpochMilliseconds(DUE_AFTER.milliseconds);

/** The events whose sample is about no order. */
const ORDERLESS: readonly NotificationEvent[] = [
    NotificationEvent.SupportReply,
    NotificationEvent.CreditsReceived,
    NotificationEvent.CreditsExpiring,
    NotificationEvent.TrialEnding,
    NotificationEvent.RenewalCharged,
    NotificationEvent.RenewalRefused,
    NotificationEvent.FriendJoined,
];

/** The details a sample notification may carry. */
type SampleDetails = Omit<FieldsOf<Notification>, 'id' | 'event' | 'receivedAt' | 'isRead'>;

/** Whether an event is one of these. */
const isOneOf = (event: NotificationEvent, ...events: readonly NotificationEvent[]): boolean =>
    events.includes(event);

/** A sample's details about its order or chat, as its event's rules need them. */
function orderDetails(
    event: NotificationEvent,
    orderId: ReturnType<typeof toOrderId>,
): Pick<
    SampleDetails,
    'orderId' | 'conversationId' | 'restaurantName' | 'preparationTime' | 'reason' | 'message'
> {
    const isOrderless = ORDERLESS.includes(event);
    const isReply = event === NotificationEvent.SupportReply;
    const isAccepted = event === NotificationEvent.OrderAccepted;
    const isDecline = isOneOf(
        event,
        NotificationEvent.OrderDeclined,
        NotificationEvent.PartDeclined,
    );
    return {
        orderId: isOrderless ? null : orderId,
        conversationId: isReply ? SAMPLE_CONVERSATION_ID : null,
        restaurantName: isOrderless ? null : 'Kodra Burger Co.',
        preparationTime: isAccepted ? Duration.ofMinutes(PREPARATION_MINUTES) : null,
        reason: isDecline ? DeclineReason.KitchenBusy : null,
        message: messageOf(event),
    };
}

/** The events whose sample carries an amount. */
const WITH_AMOUNT: readonly NotificationEvent[] = [
    NotificationEvent.ProblemRefunded,
    NotificationEvent.CreditsReceived,
    NotificationEvent.CreditsExpiring,
    NotificationEvent.RenewalCharged,
];

/** A sample's details about money, the membership or a group order, as its event needs them. */
function otherDetails(
    event: NotificationEvent,
): Pick<SampleDetails, 'amount' | 'dueAt' | 'personName' | 'groupOrderId' | 'refundMethod'> {
    const hasAmount = WITH_AMOUNT.includes(event);
    const isDue = isOneOf(event, NotificationEvent.CreditsExpiring, NotificationEvent.TrialEnding);
    const isJoin = event === NotificationEvent.FriendJoined;
    const isNamed = isJoin || event === NotificationEvent.GroupOrderPlaced;
    const isRefund = event === NotificationEvent.ProblemRefunded;
    return {
        amount: hasAmount ? toMoney(SAMPLE_AMOUNT) : null,
        dueAt: isDue ? SAMPLE_DUE_AT : null,
        personName: isNamed ? 'Arta' : null,
        groupOrderId: isJoin ? SAMPLE_GROUP_ORDER_ID : null,
        refundMethod: isRefund ? RefundMethod.Credits : null,
    };
}

/** A sample notification's details for its event, as its rules need them. */
function sampleDetails(
    event: NotificationEvent,
    orderId: ReturnType<typeof toOrderId>,
): SampleDetails {
    const aboutOrder = orderDetails(event, orderId);
    const other = otherDetails(event);
    return { ...aboutOrder, ...other };
}

/** What a sample support reply or driver message says; null for other events. */
function messageOf(event: NotificationEvent): string | null {
    if (event === NotificationEvent.SupportReply) {
        return 'Hi, this is Ubigo Support. How can we help?';
    }
    return event === NotificationEvent.DriverMessage ? 'I am outside.' : null;
}

/** A notification for tests, of any event, with the details it needs, received some seconds in. */
export function sampleNotification(
    event: NotificationEvent,
    id: string,
    seconds = 0,
    orderId = SAMPLE_ORDER_ID,
): Notification {
    const elapsed = Duration.ofSeconds(seconds);
    const receivedAt = Instant.ofEpochMilliseconds(elapsed.milliseconds);
    const notificationId = toNotificationId(id);
    const details = sampleDetails(event, orderId);
    return Notification.createNew({ id: notificationId, event, receivedAt, ...details });
}

/** A notification's fields, to rebuild it with some changed. */
export function fieldsOfNotification(notification: Notification): FieldsOf<Notification> {
    return {
        id: notification.id,
        event: notification.event,
        receivedAt: notification.receivedAt,
        orderId: notification.orderId,
        conversationId: notification.conversationId,
        restaurantName: notification.restaurantName,
        preparationTime: notification.preparationTime,
        reason: notification.reason,
        message: notification.message,
        amount: notification.amount,
        dueAt: notification.dueAt,
        personName: notification.personName,
        groupOrderId: notification.groupOrderId,
        refundMethod: notification.refundMethod,
        isRead: notification.isRead,
    };
}
