import { unreachable } from '../system/validation/unreachable';
import { NotificationKind } from './notification-kind';

/** What a notification tells the customer (REQ-NOT-1, REQ-NOT-2). */
export const NotificationEvent = {
    /** The restaurant accepted the order, with the preparation time. */
    OrderAccepted: 'orderAccepted',
    /** The restaurant declined the order, with the reason. */
    OrderDeclined: 'orderDeclined',
    /** The driver picked the order up. */
    OrderOnTheWay: 'orderOnTheWay',
    /** The order was delivered; it invites a rating. */
    OrderDelivered: 'orderDelivered',
    /** Support replied in the chat. */
    SupportReply: 'supportReply',
} as const;

/** One of the values of {@link NotificationEvent}. */
export type NotificationEvent = (typeof NotificationEvent)[keyof typeof NotificationEvent];

/** The kind of notification an event is, whose setting allows it or not. */
export function kindOfEvent(event: NotificationEvent): NotificationKind {
    switch (event) {
        case NotificationEvent.OrderAccepted:
        case NotificationEvent.OrderDeclined:
        case NotificationEvent.OrderOnTheWay:
        case NotificationEvent.OrderDelivered:
            return NotificationKind.OrderUpdates;
        case NotificationEvent.SupportReply:
            return NotificationKind.SupportMessages;
        default:
            return unreachable(event);
    }
}
