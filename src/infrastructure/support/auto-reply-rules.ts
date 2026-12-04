import { OrderStatus } from '../../domain/orders/order-status';
import { Duration } from '../../domain/system/time/duration';
import type { Instant } from '../../domain/system/time/instant';
import { formatTimeOfDay } from '../../domain/system/time/tirane-time';
import { unreachable } from '../../domain/system/validation/unreachable';

const GREETING_SECONDS = 5;
const REPLY_SECONDS = 10;

/** How long after a conversation's first message the fake support agent greets the customer. */
export const GREETING_DELAY = Duration.ofSeconds(GREETING_SECONDS);
/** How long after each later message the fake support agent replies. */
export const REPLY_DELAY = Duration.ofSeconds(REPLY_SECONDS);

/**
 * What the fake support agent says (docs/design/integrations/fake-backend.md#chat-auto-replies).
 * They are the backend's words, not the app's, so they are not in the text catalogue.
 */
export const AutoReplyText = {
    /** To a conversation's first message. */
    Greeting: 'Hi, this is Ubigo Support. How can we help?',
    /** To *cancel*, while the order waits for the restaurant. */
    CancelYourself:
        'You can cancel it yourself on the order page until the restaurant accepts it.',
    /** To *cancel*, once the restaurant has answered. */
    CancelAsked: 'We have asked the restaurant and will update you here.',
    /** To *missing*, *wrong* or *cold*. */
    Sorry: 'Sorry about that. We have noted it and will get back to you here.',
    /** To anything else. */
    Thanks: 'Thanks for your message. One of our team will reply here shortly.',
} as const;

/** One of the values of {@link AutoReplyText}. */
export type AutoReplyText = (typeof AutoReplyText)[keyof typeof AutoReplyText];

/** What the fake support agent knows of the order a conversation is about. */
export interface IOrderContext {
    /** Its status when the customer wrote. */
    readonly status: OrderStatus;
    /** When it should arrive, while it is in progress; `null` once it has ended. */
    readonly estimatedDeliveryAt: Instant | null;
}

/** The reply the fake support agent will send, and how long after the customer's message. */
export interface IAutoReply {
    /** What it says. */
    readonly text: string;
    /** How long after the customer's message it comes. */
    readonly delay: Duration;
}

const CANCEL = /\bcancel/i;
const WHERE = /\b(?:where|late|how\s+long)\b/i;
const SORRY = /\b(?:missing|wrong|cold)\b/i;

/** An order's status as the fake support agent says it: "Your order is ⟨status⟩." */
function statusWords(status: OrderStatus): string {
    switch (status) {
        case OrderStatus.AwaitingAcceptance:
            return 'waiting for the restaurant';
        case OrderStatus.Preparing:
            return 'being prepared';
        case OrderStatus.OnTheWay:
            return 'on the way';
        case OrderStatus.Delivered:
            return 'delivered';
        case OrderStatus.Declined:
            return 'declined';
        case OrderStatus.Cancelled:
            return 'cancelled';
        case OrderStatus.ReadyForPickup:
            return 'ready for pickup';
        case OrderStatus.Collected:
            return 'collected';
        default:
            return unreachable(status);
    }
}

/** The answer to *where*, *late* or *how long*: the status, and when it should arrive. */
function whereReply(order: IOrderContext): string {
    const status = `Your order is ${statusWords(order.status)}.`;
    if (order.estimatedDeliveryAt === null) {
        return status;
    }
    const time = formatTimeOfDay(order.estimatedDeliveryAt);
    return `${status} It should arrive around ${time}.`;
}

/**
 * The reply to a message after a conversation's first, chosen by words in it: *cancel*, then
 * *where*, *late* or *how long*, then *missing*, *wrong* or *cold*, then anything else. The first
 * two need the order a conversation is about; a general conversation gets the thanks instead.
 */
export function keywordReply(text: string, order: IOrderContext | null): string {
    if (order !== null && CANCEL.test(text)) {
        return order.status === OrderStatus.AwaitingAcceptance
            ? AutoReplyText.CancelYourself
            : AutoReplyText.CancelAsked;
    }
    if (order !== null && WHERE.test(text)) {
        return whereReply(order);
    }
    if (SORRY.test(text)) {
        return AutoReplyText.Sorry;
    }
    return AutoReplyText.Thanks;
}

/**
 * The fake support agent's reply to a customer's message: a greeting after 5 seconds to a
 * conversation's first message, and to each later one a reply chosen by its words after 10.
 */
export function autoReplyTo(
    text: string,
    isFirstMessage: boolean,
    order: IOrderContext | null,
): IAutoReply {
    if (isFirstMessage) {
        return { text: AutoReplyText.Greeting, delay: GREETING_DELAY };
    }
    const reply = keywordReply(text, order);
    return { text: reply, delay: REPLY_DELAY };
}
