import type { Notification } from '../../domain/notifications/notification';
import { NotificationEvent } from '../../domain/notifications/notification-event';
import { RefundMethod } from '../../domain/problem-reports/refund-method';
import type { Instant } from '../../domain/system/time/instant';
import { tiraneTimeOf } from '../../domain/system/time/tirane-time';
import { BannerTone } from '../system/components/notification-banner/banner';
import { formatLek } from '../system/text/format';
import { TEXT } from '../system/text/text';

const MS_PER_MINUTE = 60_000;

/** What a notification says: its title and text, and its tone, red for bad news. */
export interface INotificationWords {
    /** What happened: `Pizzeria Vesa accepted your order`. */
    readonly title: string;
    /** More about it: `Ready in about 20 min.` */
    readonly text: string;
    /** Red for a decline or a refusal, normal otherwise. */
    readonly tone: BannerTone;
}

const normal = (title: string, text: string): INotificationWords => ({
    title,
    text,
    tone: BannerTone.Normal,
});

const bad = (title: string, text: string): INotificationWords => ({
    title,
    text,
    tone: BannerTone.Error,
});

/** A day as the notifications write it: `12 Jan`, in Albania. */
function formatDate(at: Instant | null): string {
    if (at === null) {
        return '';
    }
    const { day, month } = tiraneTimeOf(at);
    const monthName = TEXT.notificationList.months[month - 1] ?? '';
    return TEXT.notifications.date(day, monthName);
}

/** A notification's amount as the app writes prices: `1,200 ALL`. */
const amountOf = (notification: Notification): string => formatLek(notification.amount ?? 0);

/** The restaurant a notification is about, or "The restaurant" when it names none. */
const restaurantOf = (notification: Notification): string =>
    notification.restaurantName ?? TEXT.notifications.theRestaurant;

/** A decline's reason in words, or nothing when it has none. */
const reasonOf = (notification: Notification): string =>
    notification.reason === null ? '' : TEXT.orders.declineReason[notification.reason];

/** How a notification's words are written, by its event. */
type Wording = (notification: Notification) => INotificationWords;

const WORDS = TEXT.notifications;

function accepted(notification: Notification): INotificationWords {
    const milliseconds = notification.preparationTime?.milliseconds ?? 0;
    const minutes = Math.round(milliseconds / MS_PER_MINUTE);
    const restaurant = restaurantOf(notification);
    const title = WORDS.accepted(restaurant);
    const text = WORDS.acceptedText(minutes);
    return normal(title, text);
}

function declined(notification: Notification): INotificationWords {
    const restaurant = restaurantOf(notification);
    const reason = reasonOf(notification);
    const title = WORDS.declined(restaurant);
    const text = WORDS.declinedText(reason);
    return bad(title, text);
}

function partDeclined(notification: Notification): INotificationWords {
    const restaurant = restaurantOf(notification);
    const reason = reasonOf(notification);
    const title = WORDS.partDeclined(restaurant);
    const text = WORDS.partDeclinedText(reason);
    return bad(title, text);
}

/** Words with a fixed title and a text naming the restaurant. */
const aboutRestaurant =
    (title: string, textOf: (restaurant: string) => string): Wording =>
    (notification) => {
        const restaurant = restaurantOf(notification);
        const text = textOf(restaurant);
        return normal(title, text);
    };

/** Words with a title naming the restaurant and a fixed text. */
const byRestaurant =
    (titleOf: (restaurant: string) => string, text: string): Wording =>
    (notification) => {
        const restaurant = restaurantOf(notification);
        const title = titleOf(restaurant);
        return normal(title, text);
    };

/** Words with a fixed title and the message as text. */
const aMessage =
    (title: string): Wording =>
    (notification) =>
        normal(title, notification.message ?? '');

function refunded(notification: Notification): INotificationWords {
    const amount = amountOf(notification);
    const isToCard = notification.refundMethod === RefundMethod.Card;
    const text = isToCard ? WORDS.refundedToCard(amount) : WORDS.refundedAsCredits(amount);
    return normal(WORDS.refunded, text);
}

function creditsReceived(notification: Notification): INotificationWords {
    const amount = amountOf(notification);
    const title = WORDS.creditsReceived(amount);
    return normal(title, WORDS.creditsReceivedText);
}

function creditsExpiring(notification: Notification): INotificationWords {
    const amount = amountOf(notification);
    const date = formatDate(notification.dueAt);
    const title = WORDS.creditsExpiring(amount);
    const text = WORDS.creditsExpiringText(date);
    return normal(title, text);
}

function trialEnding(notification: Notification): INotificationWords {
    const date = formatDate(notification.dueAt);
    const text = WORDS.trialEndingText(date);
    return normal(WORDS.trialEnding, text);
}

function renewalCharged(notification: Notification): INotificationWords {
    const amount = amountOf(notification);
    const text = WORDS.renewalChargedText(amount);
    return normal(WORDS.renewalCharged, text);
}

function friendJoined(notification: Notification): INotificationWords {
    const title = WORDS.friendJoined(notification.personName ?? WORDS.aFriend);
    return normal(title, WORDS.friendJoinedText);
}

function groupPlaced(notification: Notification): INotificationWords {
    const title = WORDS.groupPlaced(notification.personName ?? WORDS.theHost);
    return normal(title, WORDS.groupPlacedText);
}

/** Every event's words; the type makes sure none is left out. */
const WORDING: Readonly<Record<NotificationEvent, Wording>> = {
    [NotificationEvent.OrderAccepted]: accepted,
    [NotificationEvent.OrderDeclined]: declined,
    [NotificationEvent.OrderOnTheWay]: aboutRestaurant(WORDS.onTheWay, WORDS.onTheWayText),
    [NotificationEvent.OrderDelivered]: aboutRestaurant(WORDS.delivered, WORDS.deliveredText),
    [NotificationEvent.SupportReply]: aMessage(WORDS.supportReply),
    [NotificationEvent.SoldOutPrompt]: byRestaurant(WORDS.soldOut, WORDS.soldOutText),
    [NotificationEvent.PartDeclined]: partDeclined,
    [NotificationEvent.ReadyForPickup]: aboutRestaurant(
        WORDS.readyForPickup,
        WORDS.readyForPickupText,
    ),
    [NotificationEvent.ScheduledOrderAccepted]: byRestaurant(
        WORDS.scheduledAccepted,
        WORDS.scheduledAcceptedText,
    ),
    [NotificationEvent.DriverMessage]: aMessage(WORDS.driverMessage),
    [NotificationEvent.ProblemRefunded]: refunded,
    [NotificationEvent.CreditsReceived]: creditsReceived,
    [NotificationEvent.CreditsExpiring]: creditsExpiring,
    [NotificationEvent.TrialEnding]: trialEnding,
    [NotificationEvent.RenewalCharged]: renewalCharged,
    [NotificationEvent.RenewalRefused]: () => bad(WORDS.renewalRefused, WORDS.renewalRefusedText),
    [NotificationEvent.FriendJoined]: friendJoined,
    [NotificationEvent.GroupOrderPlaced]: groupPlaced,
};

/** What a notification says, by its event, from the text catalogue. */
export const notificationWords = (notification: Notification): INotificationWords =>
    WORDING[notification.event](notification);
