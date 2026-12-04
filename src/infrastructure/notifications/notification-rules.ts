import type { IOrderChange } from '../../application-core/orders/order-change';
import type { ISoldOutChange } from '../../application-core/orders/sold-out-items';
import type { IMessageArrival } from '../../application-core/support/message-arrival';
import type { FieldsOf } from '../../domain/system/classes/fields-of';
import { Notification } from '../../domain/notifications/notification';
import { NotificationEvent } from '../../domain/notifications/notification-event';
import { toNotificationId } from '../../domain/notifications/notification-id';
import type { DeclineReason } from '../../domain/orders/decline-reason';
import { OrderStatus } from '../../domain/orders/order-status';
import { MessageAuthor } from '../../domain/support/message-author';
import type { OrderId } from '../../domain/system/ids/order-id';
import type { Instant } from '../../domain/system/time/instant';
import { unreachable } from '../../domain/system/validation/unreachable';

/**
 * The fake push service's rules: which changes to the customer's orders and chats notify, and
 * what each notification holds (docs/design/modules/notifications.md, REQ-NOT-1, REQ-NOT-2, and
 * the events of the extended features, FND-100 answering U192).
 */

/** A notification's fields with no details: each event's rule fills in those it needs. */
type NewNotification = Omit<FieldsOf<Notification>, 'isRead'>;

/** The details a notification has none of until its rule sets them. */
const NO_DETAILS = Object.freeze({
    orderId: null,
    conversationId: null,
    restaurantName: null,
    preparationTime: null,
    reason: null,
    message: null,
    amount: null,
    dueAt: null,
    personName: null,
    groupOrderId: null,
    refundMethod: null,
});

/** A notification just received, with no details but those given. */
export function newNotification(
    fields: Pick<NewNotification, 'id' | 'event' | 'receivedAt'> & Partial<NewNotification>,
): Notification {
    return Notification.createNew({ ...NO_DETAILS, ...fields });
}

/**
 * The event an order's new status notifies of; undefined for one that does not notify. A pickup
 * order's being ready notifies (FND-100, answering U192); its being collected does not, since the
 * customer is at the counter.
 */
export function orderEventOf(status: OrderStatus): NotificationEvent | undefined {
    switch (status) {
        case OrderStatus.Preparing:
            return NotificationEvent.OrderAccepted;
        case OrderStatus.Declined:
            return NotificationEvent.OrderDeclined;
        case OrderStatus.OnTheWay:
            return NotificationEvent.OrderOnTheWay;
        case OrderStatus.Delivered:
            return NotificationEvent.OrderDelivered;
        case OrderStatus.ReadyForPickup:
            return NotificationEvent.ReadyForPickup;
        case OrderStatus.AwaitingAcceptance:
        case OrderStatus.Cancelled:
        case OrderStatus.Collected:
            return undefined;
        default:
            return unreachable(status);
    }
}

/**
 * The notification an order's status change raises: when it is accepted, with the preparation
 * time, or as a scheduled order accepted; declined, with the reason; on the way; delivered; and
 * ready for pickup. Undefined for other changes. Its ID is made from the order and the event, so
 * the same change is never listed twice.
 */
export function notificationOfOrderChange(
    change: IOrderChange,
    isScheduled = false,
): Notification | undefined {
    const statusEvent = orderEventOf(change.status);
    if (statusEvent === undefined) {
        return undefined;
    }
    const isAccepted = statusEvent === NotificationEvent.OrderAccepted;
    const event =
        isAccepted && isScheduled ? NotificationEvent.ScheduledOrderAccepted : statusEvent;
    const { order, version } = change.snapshot;
    const isDeclined = event === NotificationEvent.OrderDeclined;
    return newNotification({
        id: toNotificationId(`${event}-${order.id}`),
        event,
        receivedAt: change.at,
        orderId: order.id,
        restaurantName: order.restaurantName,
        preparationTime:
            event === NotificationEvent.OrderAccepted ? version.preparationTime : null,
        reason: isDeclined ? version.declineReason : null,
    });
}

/** One restaurant's part of a combined delivery that its restaurant declined (FND-59). */
export interface IDeclinedPart {
    /** The delivery. */
    readonly orderId: OrderId;
    /** The part's place in the delivery, from 0, in the order placed then added. */
    readonly index: number;
    /** Its restaurant's name. */
    readonly restaurantName: string;
    /** Why it declined. */
    readonly reason: DeclineReason;
    /** When it answered. */
    readonly answeredAt: Instant;
}

/**
 * The notification a declined part of a combined delivery raises, with its restaurant and the
 * reason, while the rest goes ahead (FND-59, FND-100 answering U192). Its ID is made from the
 * order and the part's place in it, which keeps it within an ID's length.
 */
export const notificationOfDeclinedPart = (part: IDeclinedPart): Notification =>
    newNotification({
        id: toNotificationId(`${NotificationEvent.PartDeclined}-${part.orderId}-${part.index}`),
        event: NotificationEvent.PartDeclined,
        receivedAt: part.answeredAt,
        orderId: part.orderId,
        restaurantName: part.restaurantName,
        reason: part.reason,
    });

/**
 * The notification a sold-out prompt raises when the restaurant raises it, so the customer
 * answers within its 5 minutes (FND-77, FND-100 answering U192); none when it is settled with no
 * answer. Its ID is made from the prompt's.
 */
export function notificationOfSoldOut(
    change: ISoldOutChange,
    restaurantName: string | null,
): Notification | undefined {
    const { prompt, at } = change;
    const isRaised = prompt.answer === null && at.equals(prompt.raisedAt);
    if (!isRaised) {
        return undefined;
    }
    return newNotification({
        id: toNotificationId(`${NotificationEvent.SoldOutPrompt}-${prompt.id}`),
        event: NotificationEvent.SoldOutPrompt,
        receivedAt: prompt.raisedAt,
        orderId: prompt.orderId,
        restaurantName,
    });
}

/**
 * The notification a message in one of the customer's conversations raises: one for each reply
 * from support, and one for each message from an order's driver (FND-100 answering U177 and
 * U192), none for the customer's own messages. Its ID is made from the message's.
 */
export function notificationOfArrival(arrival: IMessageArrival): Notification | undefined {
    const { message, orderId } = arrival;
    if (message.author === MessageAuthor.Support) {
        const event = NotificationEvent.SupportReply;
        return newNotification({
            id: toNotificationId(`${event}-${message.id}`),
            event,
            receivedAt: message.sentAt,
            orderId,
            conversationId: arrival.conversationId,
            message: message.text,
        });
    }
    if (message.author === MessageAuthor.Driver && orderId !== null) {
        const event = NotificationEvent.DriverMessage;
        return newNotification({
            id: toNotificationId(`${event}-${message.id}`),
            event,
            receivedAt: message.sentAt,
            orderId,
            message: message.text,
        });
    }
    return undefined;
}
