import { DeclineReason } from '../orders/decline-reason';
import { toConversationId } from '../support/conversation-id';
import { toOrderId } from '../system/ids/order-id';
import type { FieldsOf } from '../system/classes/fields-of';
import { Duration } from '../system/time/duration';
import { Instant } from '../system/time/instant';
import { Notification } from './notification';
import { NotificationEvent } from './notification-event';
import { toNotificationId } from './notification-id';

/** The order the sample notifications are about. */
export const SAMPLE_ORDER_ID = toOrderId('order-1');
/** The conversation the sample support replies are in. */
export const SAMPLE_CONVERSATION_ID = toConversationId('conversation-1');

const PREPARATION_MINUTES = 20;

/** A notification for tests: an order update, or a support reply, received some seconds in. */
export function sampleNotification(
    event: NotificationEvent,
    id: string,
    seconds = 0,
    orderId = SAMPLE_ORDER_ID,
): Notification {
    const isReply = event === NotificationEvent.SupportReply;
    const elapsed = Duration.ofSeconds(seconds);
    const receivedAt = Instant.ofEpochMilliseconds(elapsed.milliseconds);
    const preparationTime =
        event === NotificationEvent.OrderAccepted ? Duration.ofMinutes(PREPARATION_MINUTES) : null;
    const reason = event === NotificationEvent.OrderDeclined ? DeclineReason.KitchenBusy : null;
    const notificationId = toNotificationId(id);
    return Notification.createNew({
        id: notificationId,
        event,
        receivedAt,
        orderId: isReply ? null : orderId,
        conversationId: isReply ? SAMPLE_CONVERSATION_ID : null,
        restaurantName: isReply ? null : 'Kodra Burger Co.',
        preparationTime,
        reason,
        message: isReply ? 'Hi, this is Ubigo Support. How can we help?' : null,
    });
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
        isRead: notification.isRead,
    };
}
