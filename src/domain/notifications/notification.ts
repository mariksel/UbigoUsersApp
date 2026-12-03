import type { FieldsOf } from '../system/classes/fields-of';
import type { OrderId } from '../system/ids/order-id';
import type { DeclineReason } from '../orders/decline-reason';
import type { Duration } from '../system/time/duration';
import type { Instant } from '../system/time/instant';
import type { ConversationId } from '../support/conversation-id';
import { kindOfEvent, NotificationEvent } from './notification-event';
import type { NotificationId } from './notification-id';
import type { NotificationKind } from './notification-kind';
import type { NotificationTarget } from './notification-target';
import { chatTarget, orderTarget } from './notification-target';

/** What a notification needs besides its event, by event; a missing one is a bug. */
function missingDetail(fields: FieldsOf<Notification>): string | undefined {
    const isSupportReply = fields.event === NotificationEvent.SupportReply;
    if (isSupportReply && (fields.conversationId === null || fields.message === null)) {
        return 'a support reply needs its conversation and message';
    }
    if (!isSupportReply && fields.orderId === null) {
        return 'an order update needs its order';
    }
    if (fields.event === NotificationEvent.OrderAccepted && fields.preparationTime === null) {
        return 'an accepted order needs its preparation time';
    }
    if (fields.event === NotificationEvent.OrderDeclined && fields.reason === null) {
        return 'a declined order needs its reason';
    }
    return undefined;
}

/**
 * A push notification the device received: an order's status change or a support reply
 * (REQ-NOT-1, REQ-NOT-2). It is shown as an in-app banner for now (FND-27) and kept in the
 * notifications list behind the bell, unread until tapped (FND-40). It holds what the words are
 * made from; the UI writes them from the text catalogue.
 */
export class Notification {
    /** A notification, which must have the details its event needs. */
    static create(fields: FieldsOf<Notification>): Notification {
        const missing = missingDetail(fields);
        if (missing !== undefined) {
            throw new RangeError(`Invalid notification ${fields.id}: ${missing}.`);
        }
        return new Notification(
            fields.id,
            fields.event,
            fields.receivedAt,
            fields.orderId,
            fields.conversationId,
            fields.restaurantName,
            fields.preparationTime,
            fields.reason,
            fields.message,
            fields.isRead,
        );
    }

    /** A notification just received, unread. */
    static createNew(fields: Omit<FieldsOf<Notification>, 'isRead'>): Notification {
        return Notification.create({ ...fields, isRead: false });
    }

    declare private readonly brand: never;

    private constructor(
        /** Made from what it is about, so the same news is never listed twice. */
        readonly id: NotificationId,
        /** What it tells. */
        readonly event: NotificationEvent,
        /** When the device received it. */
        readonly receivedAt: Instant,
        /** The order it is about; a support reply has it when its chat is about an order. */
        readonly orderId: OrderId | null,
        /** The conversation a support reply is in; `null` for an order update. */
        readonly conversationId: ConversationId | null,
        /** The restaurant of the order it is about, when there is one. */
        readonly restaurantName: string | null,
        /** How long an accepted order takes to prepare; `null` for other events. */
        readonly preparationTime: Duration | null,
        /** Why the restaurant declined; `null` for other events. */
        readonly reason: DeclineReason | null,
        /** What support replied; `null` for order updates. */
        readonly message: string | null,
        /** Whether it has been tapped, in the list or as a banner. */
        readonly isRead: boolean,
    ) {
        Object.freeze(this);
    }

    /** Its kind, whose setting allows it or not. */
    kind(): NotificationKind {
        return kindOfEvent(this.event);
    }

    /** What it opens when tapped: its order, or the chat of a support reply (REQ-NOT-4). */
    target(): NotificationTarget {
        if (this.conversationId !== null && this.event === NotificationEvent.SupportReply) {
            return chatTarget(this.conversationId);
        }
        const orderId = this.orderId;
        if (orderId === null) {
            throw new Error(`Notification ${this.id} has no order.`);
        }
        return orderTarget(orderId);
    }

    /** The same notification, read. */
    asRead(): Notification {
        return new Notification(
            this.id,
            this.event,
            this.receivedAt,
            this.orderId,
            this.conversationId,
            this.restaurantName,
            this.preparationTime,
            this.reason,
            this.message,
            true,
        );
    }
}
