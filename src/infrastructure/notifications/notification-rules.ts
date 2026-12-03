import type { IOrderChange } from '../../application-core/orders/order-change';
import type { IMessageArrival } from '../../application-core/support/message-arrival';
import { Notification } from '../../domain/notifications/notification';
import { NotificationEvent } from '../../domain/notifications/notification-event';
import { toNotificationId } from '../../domain/notifications/notification-id';
import { OrderStatus } from '../../domain/orders/order-status';
import { MessageAuthor } from '../../domain/support/message-author';
import { unreachable } from '../../domain/system/validation/unreachable';

/**
 * The fake push service's rules: which changes to the customer's orders and chats notify, and
 * what each notification holds (docs/design/modules/notifications.md, REQ-NOT-1, REQ-NOT-2).
 */

/** The event an order's new status notifies of; undefined for one that does not notify. */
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
        case OrderStatus.AwaitingAcceptance:
        case OrderStatus.Cancelled:
            return undefined;
        default:
            return unreachable(status);
    }
}

/**
 * The notification an order's status change raises: when it is accepted, with the preparation
 * time; declined, with the reason; on the way; and delivered. Undefined for other changes. Its ID
 * is made from the order and the event, so the same change is never listed twice.
 */
export function notificationOfOrderChange(change: IOrderChange): Notification | undefined {
    const event = orderEventOf(change.status);
    if (event === undefined) {
        return undefined;
    }
    const { order, version } = change.snapshot;
    const id = toNotificationId(`${event}-${order.id}`);
    const isAccepted = event === NotificationEvent.OrderAccepted;
    const isDeclined = event === NotificationEvent.OrderDeclined;
    return Notification.createNew({
        id,
        event,
        receivedAt: change.at,
        orderId: order.id,
        conversationId: null,
        restaurantName: order.restaurantName,
        preparationTime: isAccepted ? version.preparationTime : null,
        reason: isDeclined ? version.declineReason : null,
        message: null,
    });
}

/**
 * The notification a message in the customer's chat raises: one for each reply from support,
 * none for the customer's own messages. Its ID is made from the message's.
 */
export function notificationOfArrival(arrival: IMessageArrival): Notification | undefined {
    const { message } = arrival;
    if (message.author !== MessageAuthor.Support) {
        return undefined;
    }
    const event = NotificationEvent.SupportReply;
    const id = toNotificationId(`${event}-${message.id}`);
    return Notification.createNew({
        id,
        event,
        receivedAt: message.sentAt,
        orderId: arrival.orderId,
        conversationId: arrival.conversationId,
        restaurantName: null,
        preparationTime: null,
        reason: null,
        message: message.text,
    });
}
