import type { GroupOrderId } from '../group-orders/group-order-id';
import type { FieldsOf } from '../system/classes/fields-of';
import type { OrderId } from '../system/ids/order-id';
import type { Money } from '../system/money/numbers';
import type { DeclineReason } from '../orders/decline-reason';
import type { RefundMethod } from '../problem-reports/refund-method';
import type { Duration } from '../system/time/duration';
import type { Instant } from '../system/time/instant';
import type { ConversationId } from '../support/conversation-id';
import { kindOfEvent, NotificationEvent } from './notification-event';
import type { NotificationId } from './notification-id';
import type { NotificationKind } from './notification-kind';
import type { NotificationTarget } from './notification-target';
import {
    chatTarget,
    groupOrderTarget,
    MEMBERSHIP_TARGET,
    orderTarget,
    WALLET_TARGET,
} from './notification-target';

/** The details a notification may carry besides its event, each null when it has none. */
const Detail = {
    OrderId: 'orderId',
    ConversationId: 'conversationId',
    RestaurantName: 'restaurantName',
    PreparationTime: 'preparationTime',
    Reason: 'reason',
    Message: 'message',
    Amount: 'amount',
    DueAt: 'dueAt',
    PersonName: 'personName',
    GroupOrderId: 'groupOrderId',
    RefundMethod: 'refundMethod',
} as const;

/** One of the details a notification may carry. */
type Detail = (typeof Detail)[keyof typeof Detail];

/** The details each event needs; a notification without one of them is a bug. */
const NEEDED: Readonly<Record<NotificationEvent, readonly Detail[]>> = Object.freeze({
    [NotificationEvent.OrderAccepted]: [Detail.OrderId, Detail.PreparationTime],
    [NotificationEvent.OrderDeclined]: [Detail.OrderId, Detail.Reason],
    [NotificationEvent.OrderOnTheWay]: [Detail.OrderId],
    [NotificationEvent.OrderDelivered]: [Detail.OrderId],
    [NotificationEvent.SupportReply]: [Detail.ConversationId, Detail.Message],
    [NotificationEvent.SoldOutPrompt]: [Detail.OrderId],
    [NotificationEvent.PartDeclined]: [Detail.OrderId, Detail.RestaurantName, Detail.Reason],
    [NotificationEvent.ReadyForPickup]: [Detail.OrderId],
    [NotificationEvent.ScheduledOrderAccepted]: [Detail.OrderId],
    [NotificationEvent.DriverMessage]: [Detail.OrderId, Detail.Message],
    [NotificationEvent.ProblemRefunded]: [Detail.OrderId, Detail.Amount, Detail.RefundMethod],
    [NotificationEvent.CreditsReceived]: [Detail.Amount],
    [NotificationEvent.CreditsExpiring]: [Detail.Amount, Detail.DueAt],
    [NotificationEvent.TrialEnding]: [Detail.DueAt],
    [NotificationEvent.RenewalCharged]: [Detail.Amount],
    [NotificationEvent.RenewalRefused]: [],
    [NotificationEvent.FriendJoined]: [Detail.GroupOrderId],
    [NotificationEvent.GroupOrderPlaced]: [Detail.OrderId],
});

/** The events that open the wallet, and those that open the membership. */
const WALLET_EVENTS: readonly NotificationEvent[] = [
    NotificationEvent.CreditsReceived,
    NotificationEvent.CreditsExpiring,
];
const MEMBERSHIP_EVENTS: readonly NotificationEvent[] = [
    NotificationEvent.TrialEnding,
    NotificationEvent.RenewalCharged,
    NotificationEvent.RenewalRefused,
];

/** The first detail its event needs that a notification lacks, or undefined when it has all. */
const missingDetail = (fields: FieldsOf<Notification>): Detail | undefined =>
    NEEDED[fields.event].find((detail) => fields[detail] === null);

/**
 * A push notification the device received: an order's status change, a support reply, or the
 * news of the extended features, such as a driver's message, credits or a friend joining a group
 * order (REQ-NOT-1, REQ-NOT-2, FND-100). It is shown as an in-app banner for now (FND-27) and kept
 * in the notifications list behind the bell, unread until tapped (FND-40). It holds what the words
 * are made from; the UI writes them from the text catalogue.
 */
export class Notification {
    /** A notification, which must have the details its event needs. */
    static create(fields: FieldsOf<Notification>): Notification {
        const missing = missingDetail(fields);
        if (missing !== undefined) {
            throw new RangeError(
                `Invalid notification ${fields.id}: ${fields.event} needs its ${missing}.`,
            );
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
            fields.amount,
            fields.dueAt,
            fields.personName,
            fields.groupOrderId,
            fields.refundMethod,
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
        /** The conversation a support reply is in; `null` for other events. */
        readonly conversationId: ConversationId | null,
        /** The restaurant of the order, or of the part, it is about, when there is one. */
        readonly restaurantName: string | null,
        /** How long an accepted order takes to prepare; `null` for other events. */
        readonly preparationTime: Duration | null,
        /** Why the restaurant declined the order or the part; `null` for other events. */
        readonly reason: DeclineReason | null,
        /** What support or the driver wrote; `null` for other events. */
        readonly message: string | null,
        /** The credits received or expiring, the refund or the month charged; null for others. */
        readonly amount: Money | null,
        /** When the credits expire, or the trial ends; `null` for other events. */
        readonly dueAt: Instant | null,
        /** The first name of the friend who joined, or of the host who placed; `null` for none. */
        readonly personName: string | null,
        /** The group order a friend joined; `null` for other events. */
        readonly groupOrderId: GroupOrderId | null,
        /** How a problem report's refund was given; `null` for other events. */
        readonly refundMethod: RefundMethod | null,
        /** Whether it has been tapped, in the list or as a banner. */
        readonly isRead: boolean,
    ) {
        Object.freeze(this);
    }

    /** Its kind, whose setting allows it or not. */
    kind(): NotificationKind {
        return kindOfEvent(this.event);
    }

    /**
     * What it opens when tapped (REQ-NOT-4): a support reply's chat, the wallet for credits, the
     * membership for its news, the group order a friend joined, and the order for the rest.
     */
    target(): NotificationTarget {
        if (this.conversationId !== null && this.event === NotificationEvent.SupportReply) {
            return chatTarget(this.conversationId);
        }
        if (WALLET_EVENTS.includes(this.event)) {
            return WALLET_TARGET;
        }
        if (MEMBERSHIP_EVENTS.includes(this.event)) {
            return MEMBERSHIP_TARGET;
        }
        if (this.groupOrderId !== null && this.event === NotificationEvent.FriendJoined) {
            return groupOrderTarget(this.groupOrderId);
        }
        const orderId = this.orderId;
        if (orderId === null) {
            throw new Error(`Notification ${this.id} has no order.`);
        }
        return orderTarget(orderId);
    }

    /** The same notification, read. */
    asRead(): Notification {
        return Notification.create({ ...this.fields(), isRead: true });
    }

    private fields(): FieldsOf<Notification> {
        return {
            id: this.id,
            event: this.event,
            receivedAt: this.receivedAt,
            orderId: this.orderId,
            conversationId: this.conversationId,
            restaurantName: this.restaurantName,
            preparationTime: this.preparationTime,
            reason: this.reason,
            message: this.message,
            amount: this.amount,
            dueAt: this.dueAt,
            personName: this.personName,
            groupOrderId: this.groupOrderId,
            refundMethod: this.refundMethod,
            isRead: this.isRead,
        };
    }
}
