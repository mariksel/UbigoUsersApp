import type { ISmsMessage } from '../../application-core/account/sms-message';
import type { Notification } from '../../domain/notifications/notification';
import { NotificationEvent } from '../../domain/notifications/notification-event';
import type { NotificationTarget } from '../../domain/notifications/notification-target';
import {
    chatTarget,
    orderTarget,
    TargetKind,
} from '../../domain/notifications/notification-target';
import { toConversationId } from '../../domain/support/conversation-id';
import { isWellFormedId } from '../../domain/system/ids/branded-id';
import { toOrderId } from '../../domain/system/ids/order-id';
import { unreachable } from '../../domain/system/validation/unreachable';
import { BannerTone } from '../system/components/notification-banner/banner';
import type { IBanner } from '../system/components/notification-banner/banner';
import { TEXT } from '../system/text/text';
import { conversationLink, orderLink } from './paths';
import type { IShellBanner } from './shell-slots';

const MS_PER_MINUTE = 60_000;
/** An order's screen, `/orders/<id>`, and a conversation's, `/support/<id>`. */
const ORDER_URL = /^\/orders\/([^/?#]+)/;
const CONVERSATION_URL = /^\/support\/([^/?#]+)/;

/** A banner from Ubigo, shown now. */
const fromUbigo = (title: string, text: string, tone: BannerTone): IBanner => ({
    source: TEXT.notifications.source,
    time: TEXT.common.now,
    title,
    text,
    tone,
});

/** An accepted order's banner, with how long it takes to prepare. */
function acceptedBanner(notification: Notification, restaurant: string): IBanner {
    const milliseconds = notification.preparationTime?.milliseconds ?? 0;
    const minutes = Math.round(milliseconds / MS_PER_MINUTE);
    const title = TEXT.notifications.accepted(restaurant);
    const text = TEXT.notifications.acceptedText(minutes);
    return fromUbigo(title, text, BannerTone.Normal);
}

/** A declined order's banner, red, with the reason. */
function declinedBanner(notification: Notification, restaurant: string): IBanner {
    const reason = notification.reason;
    const reasonText = reason === null ? '' : TEXT.orders.declineReason[reason];
    const title = TEXT.notifications.declined(restaurant);
    const text = TEXT.notifications.declinedText(reasonText);
    return fromUbigo(title, text, BannerTone.Error);
}

/** The words of a notification's banner, by its event, from the text catalogue. */
function bannerOf(notification: Notification): IBanner {
    const words = TEXT.notifications;
    const restaurant = notification.restaurantName ?? words.theRestaurant;
    switch (notification.event) {
        case NotificationEvent.OrderAccepted:
            return acceptedBanner(notification, restaurant);
        case NotificationEvent.OrderDeclined:
            return declinedBanner(notification, restaurant);
        case NotificationEvent.OrderOnTheWay: {
            const text = words.onTheWayText(restaurant);
            return fromUbigo(words.onTheWay, text, BannerTone.Normal);
        }
        case NotificationEvent.OrderDelivered: {
            const text = words.deliveredText(restaurant);
            return fromUbigo(words.delivered, text, BannerTone.Normal);
        }
        case NotificationEvent.SupportReply: {
            const text = notification.message ?? '';
            return fromUbigo(words.supportReply, text, BannerTone.Normal);
        }
        default:
            return unreachable(notification.event);
    }
}

/** The link to what a notification opens: its order, or its chat. */
export function targetLink(target: NotificationTarget): string {
    switch (target.kind) {
        case TargetKind.Order:
            return orderLink(target.orderId);
        case TargetKind.Chat:
            return conversationLink(target.conversationId);
        default:
            return unreachable(target);
    }
}

/**
 * A notification's banner in the shell (REQ-NOT-3): the order's news or support's reply, red for
 * a declined order, opening what it is about (REQ-NOT-4).
 */
export function notificationBanner(notification: Notification): IShellBanner {
    const banner = bannerOf(notification);
    const target = notification.target();
    const link = targetLink(target);
    return { banner, link };
}

/** The banner that shows a sign-in code the fake SMS brought (FND-27). It opens nothing. */
export function smsBanner(message: ISmsMessage): IShellBanner {
    const title = TEXT.sms.code(message.code.digits);
    const banner: IBanner = {
        source: TEXT.sms.source,
        time: TEXT.common.now,
        title,
        text: TEXT.sms.note,
        tone: BannerTone.Normal,
    };
    return { banner, link: '' };
}

/**
 * The banner that says the demo data was reset because it could not be read
 * (docs/design/data/persistence.md#change-rules). It opens nothing.
 */
export const DEMO_DATA_RESET_BANNER: IShellBanner = Object.freeze({
    banner: Object.freeze({
        source: TEXT.notifications.source,
        time: TEXT.common.now,
        title: TEXT.demoDataReset.title,
        text: TEXT.demoDataReset.text,
        tone: BannerTone.Normal,
    }),
    link: '',
});

/** The ID in an address, if it has one that is well formed. */
function idIn(url: string, pattern: RegExp): string | undefined {
    const match = pattern.exec(url)?.[1];
    return match !== undefined && isWellFormedId(match) ? match : undefined;
}

/**
 * What the screen at an address shows, for the notifications not to raise a banner about it: an
 * order's screen, a conversation, or nothing in particular.
 */
export function targetOfUrl(url: string): NotificationTarget | undefined {
    const orderId = idIn(url, ORDER_URL);
    if (orderId !== undefined) {
        const id = toOrderId(orderId);
        return orderTarget(id);
    }
    const conversationId = idIn(url, CONVERSATION_URL);
    if (conversationId !== undefined) {
        const id = toConversationId(conversationId);
        return chatTarget(id);
    }
    return undefined;
}
