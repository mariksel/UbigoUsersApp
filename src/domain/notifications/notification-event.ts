import { NotificationKind } from './notification-kind';

/**
 * What a notification tells the customer (REQ-NOT-1, REQ-NOT-2), with the events the extended
 * features add (FND-100, answering U192).
 */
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
    /** The restaurant found an item sold out and suggests a substitute, for 5 minutes (FND-77). */
    SoldOutPrompt: 'soldOutPrompt',
    /** One restaurant of a combined delivery declined its part, with the reason (FND-59). */
    PartDeclined: 'partDeclined',
    /** A pickup order is ready at the restaurant's counter (FND-74). */
    ReadyForPickup: 'readyForPickup',
    /** The restaurant accepted a scheduled order (FND-73). */
    ScheduledOrderAccepted: 'scheduledOrderAccepted',
    /** The order's driver wrote in the chat with the driver (FND-90, FND-100). */
    DriverMessage: 'driverMessage',
    /** A problem report's refund was given, as credits or to the card (FND-82). */
    ProblemRefunded: 'problemRefunded',
    /** Credits were added to the wallet (FND-66). */
    CreditsReceived: 'creditsReceived',
    /** Credits expire soon: 30 days, then 7 days, before (FND-100, answering U169). */
    CreditsExpiring: 'creditsExpiring',
    /** The membership's free trial ends in 2 days (FND-78). */
    TrialEnding: 'trialEnding',
    /** A month of the membership was charged to the card (FND-78). */
    RenewalCharged: 'renewalCharged',
    /** The card refused a month of the membership; it is retried for 3 days (FND-100). */
    RenewalRefused: 'renewalRefused',
    /** A friend joined the customer's group order (FND-75). */
    FriendJoined: 'friendJoined',
    /** The host placed the group order the customer is in (FND-75). */
    GroupOrderPlaced: 'groupOrderPlaced',
} as const;

/** One of the values of {@link NotificationEvent}. */
export type NotificationEvent = (typeof NotificationEvent)[keyof typeof NotificationEvent];

/**
 * Each event's kind. Order and driver events follow the order-updates setting; problem refunds,
 * credits and the membership the money-and-membership one; friends joining and the host placing
 * the group-orders one (FND-100, answering U192 and U193).
 */
const KIND_OF_EVENT: Readonly<Record<NotificationEvent, NotificationKind>> = Object.freeze({
    [NotificationEvent.OrderAccepted]: NotificationKind.OrderUpdates,
    [NotificationEvent.OrderDeclined]: NotificationKind.OrderUpdates,
    [NotificationEvent.OrderOnTheWay]: NotificationKind.OrderUpdates,
    [NotificationEvent.OrderDelivered]: NotificationKind.OrderUpdates,
    [NotificationEvent.SupportReply]: NotificationKind.SupportMessages,
    [NotificationEvent.SoldOutPrompt]: NotificationKind.OrderUpdates,
    [NotificationEvent.PartDeclined]: NotificationKind.OrderUpdates,
    [NotificationEvent.ReadyForPickup]: NotificationKind.OrderUpdates,
    [NotificationEvent.ScheduledOrderAccepted]: NotificationKind.OrderUpdates,
    [NotificationEvent.DriverMessage]: NotificationKind.OrderUpdates,
    [NotificationEvent.ProblemRefunded]: NotificationKind.MoneyAndMembership,
    [NotificationEvent.CreditsReceived]: NotificationKind.MoneyAndMembership,
    [NotificationEvent.CreditsExpiring]: NotificationKind.MoneyAndMembership,
    [NotificationEvent.TrialEnding]: NotificationKind.MoneyAndMembership,
    [NotificationEvent.RenewalCharged]: NotificationKind.MoneyAndMembership,
    [NotificationEvent.RenewalRefused]: NotificationKind.MoneyAndMembership,
    [NotificationEvent.FriendJoined]: NotificationKind.GroupOrders,
    [NotificationEvent.GroupOrderPlaced]: NotificationKind.GroupOrders,
});

/** The kind of notification an event is, whose setting allows it or not. */
export const kindOfEvent = (event: NotificationEvent): NotificationKind => KIND_OF_EVENT[event];
