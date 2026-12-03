import { describe, expect, it } from 'vitest';

import { OrderStatus } from '../../domain/orders/order-status';
import { Instant } from '../../domain/system/time/instant';
import type { IOrderContext } from './auto-reply-rules';
import {
    autoReplyTo,
    AutoReplyText,
    GREETING_DELAY,
    keywordReply,
    REPLY_DELAY,
} from './auto-reply-rules';

/** 2026-12-03 19:05 in Tirana, which is UTC+1 in winter. */
const ARRIVAL_UTC = Date.UTC(2026, 11, 3, 18, 5);
const ARRIVAL = Instant.ofEpochMilliseconds(ARRIVAL_UTC);

const order = (status: OrderStatus, isActive = true): IOrderContext => ({
    status,
    estimatedDeliveryAt: isActive ? ARRIVAL : null,
});

const WAITING = order(OrderStatus.AwaitingAcceptance);
const PREPARING = order(OrderStatus.Preparing);
const ON_THE_WAY = order(OrderStatus.OnTheWay);
const DELIVERED = order(OrderStatus.Delivered, false);

describe("the fake support agent's first reply", () => {
    it.each(['Hello', 'Where is my order?', 'cancel please'])(
        'greets the customer after 5 seconds, whatever the first message says: %s',
        (text) => {
            const reply = autoReplyTo(text, true, WAITING);

            expect(reply).toEqual({ text: AutoReplyText.Greeting, delay: GREETING_DELAY });
        },
    );
});

describe("the fake support agent's later replies", () => {
    it('come after 10 seconds', () => {
        const reply = autoReplyTo('Thanks', false, null);

        expect(reply).toEqual({ text: AutoReplyText.Thanks, delay: REPLY_DELAY });
        expect(REPLY_DELAY.milliseconds).toBe(10_000);
        expect(GREETING_DELAY.milliseconds).toBe(5000);
    });

    it.each<[string, IOrderContext | null, string]>([
        ['I want to cancel', WAITING, AutoReplyText.CancelYourself],
        ['Can I CANCEL it?', PREPARING, AutoReplyText.CancelAsked],
        ['cancellation please', ON_THE_WAY, AutoReplyText.CancelAsked],
        ['cancel, where is it?', WAITING, AutoReplyText.CancelYourself],
        [
            'Where is my order?',
            WAITING,
            'Your order is waiting for the restaurant. It should arrive around 19:05.',
        ],
        ['It is late', PREPARING, 'Your order is being prepared. It should arrive around 19:05.'],
        [
            'How  long will it take?',
            ON_THE_WAY,
            'Your order is on the way. It should arrive around 19:05.',
        ],
        ['where is it', DELIVERED, 'Your order is delivered.'],
        [
            'where is the wrong drink',
            ON_THE_WAY,
            'Your order is on the way. It should arrive around 19:05.',
        ],
        ['An item is missing', DELIVERED, AutoReplyText.Sorry],
        ['This is the wrong order', DELIVERED, AutoReplyText.Sorry],
        ['The food is cold', null, AutoReplyText.Sorry],
        ['I want to cancel', null, AutoReplyText.Thanks],
        ['Where is my order?', null, AutoReplyText.Thanks],
        ['I love the chocolate', DELIVERED, AutoReplyText.Thanks],
        ['Somewhere nice', WAITING, AutoReplyText.Thanks],
        ['Thanks!', WAITING, AutoReplyText.Thanks],
    ])('answer "%s" by its words', (text, context, expected) => {
        const reply = keywordReply(text, context);

        expect(reply).toBe(expected);
    });

    it.each([
        [OrderStatus.Declined, 'Your order is declined.'],
        [OrderStatus.Cancelled, 'Your order is cancelled.'],
    ])('say an ended order is %s, with no arrival', (status, expected) => {
        const context = order(status, false);

        const reply = keywordReply('where is it', context);

        expect(reply).toBe(expected);
    });
});
