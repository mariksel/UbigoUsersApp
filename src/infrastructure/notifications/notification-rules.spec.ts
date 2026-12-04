import { describe, expect, it } from 'vitest';

import type { IMessageArrival } from '../../application-core/support/message-arrival';
import { NotificationEvent } from '../../domain/notifications/notification-event';
import { DeclineReason } from '../../domain/orders/decline-reason';
import { OrderStatus } from '../../domain/orders/order-status';
import { SoldOutAnswer } from '../../domain/orders/sold-out-answer';
import { SoldOutPrompt } from '../../domain/orders/sold-out-prompt';
import { toSoldOutPromptId } from '../../domain/orders/sold-out-prompt-id';
import { toConversationId } from '../../domain/support/conversation-id';
import { MessageAuthor } from '../../domain/support/message-author';
import { toMessageId } from '../../domain/support/message-id';
import { toOrderId } from '../../domain/system/ids/order-id';
import { toCount } from '../../domain/system/math/math';
import { toMoney } from '../../domain/system/money/numbers';
import { Duration } from '../../domain/system/time/duration';
import { Instant } from '../../domain/system/time/instant';
import { snapshotOf } from '../support/stub-orders.testing';
import { QOFTE } from '../orders/orders.testing';
import {
    notificationOfArrival,
    notificationOfDeclinedPart,
    notificationOfOrderChange,
    notificationOfSoldOut,
    orderEventOf,
} from './notification-rules';

const AT = Instant.ofEpochMilliseconds(1_000_000);
const CONVERSATION_ID = toConversationId('conversation-1');
const PREPARATION = Duration.ofMinutes(15);

/** A change of the order `order-1` to a status. */
function changeTo(status: OrderStatus): Parameters<typeof notificationOfOrderChange>[0] {
    const snapshot = snapshotOf('order-1', status);
    return { status, at: AT, isCatchUp: false, snapshot };
}

/** A message arriving in a conversation about `order-1`. */
function arrival(author: MessageAuthor): IMessageArrival {
    const message = {
        id: toMessageId('message-1'),
        author,
        text: 'Hi, this is Ubigo Support. How can we help?',
        sentAt: AT,
        idempotencyKey: null,
    };
    const snapshot = snapshotOf('order-1', OrderStatus.Preparing);
    return {
        conversationId: CONVERSATION_ID,
        orderId: snapshot.order.id,
        message,
        isCatchUp: false,
    };
}

describe('which order statuses notify', () => {
    it.each([
        [OrderStatus.AwaitingAcceptance, undefined],
        [OrderStatus.Preparing, NotificationEvent.OrderAccepted],
        [OrderStatus.Declined, NotificationEvent.OrderDeclined],
        [OrderStatus.OnTheWay, NotificationEvent.OrderOnTheWay],
        [OrderStatus.Delivered, NotificationEvent.OrderDelivered],
        [OrderStatus.Cancelled, undefined],
        [OrderStatus.ReadyForPickup, NotificationEvent.ReadyForPickup],
        [OrderStatus.Collected, undefined],
    ])('%s notifies of %s', (status, expected) => {
        const event = orderEventOf(status);

        expect(event).toBe(expected);
    });
});

describe("an order's notification", () => {
    it('tells of an acceptance with the preparation time', () => {
        const change = changeTo(OrderStatus.Preparing);

        const notification = notificationOfOrderChange(change);

        expect(notification).toMatchObject({
            id: 'orderAccepted-order-1',
            event: NotificationEvent.OrderAccepted,
            receivedAt: AT,
            orderId: 'order-1',
            conversationId: null,
            restaurantName: 'Kodra Burger Co.',
            preparationTime: PREPARATION,
            reason: null,
            message: null,
            isRead: false,
        });
    });

    it('tells of a decline with the reason', () => {
        const change = changeTo(OrderStatus.Declined);

        const notification = notificationOfOrderChange(change);

        expect(notification).toMatchObject({
            event: NotificationEvent.OrderDeclined,
            preparationTime: null,
            reason: DeclineReason.KitchenBusy,
        });
    });

    it.each([OrderStatus.OnTheWay, OrderStatus.Delivered])('tells of %s alone', (status) => {
        const change = changeTo(status);

        const notification = notificationOfOrderChange(change);

        expect(notification).toMatchObject({ preparationTime: null, reason: null });
    });

    it('tells of a scheduled order accepted as such, with no preparation time', () => {
        const change = changeTo(OrderStatus.Preparing);

        const notification = notificationOfOrderChange(change, true);

        expect(notification).toMatchObject({
            id: 'scheduledOrderAccepted-order-1',
            event: NotificationEvent.ScheduledOrderAccepted,
            preparationTime: null,
        });
    });

    it('tells a pickup order ready, scheduled or not', () => {
        const change = changeTo(OrderStatus.ReadyForPickup);

        const notification = notificationOfOrderChange(change, true);

        expect(notification).toMatchObject({
            id: 'readyForPickup-order-1',
            event: NotificationEvent.ReadyForPickup,
            restaurantName: 'Kodra Burger Co.',
        });
    });

    it.each([OrderStatus.AwaitingAcceptance, OrderStatus.Cancelled, OrderStatus.Collected])(
        'is not raised for %s',
        (status) => {
            const change = changeTo(status);

            const notification = notificationOfOrderChange(change);

            expect(notification).toBeUndefined();
        },
    );
});

describe("a declined part's notification", () => {
    it('tells of the part, with its restaurant and reason, keyed by its place', () => {
        const part = {
            orderId: toOrderId('order-1'),
            index: 2,
            restaurantName: 'Zgara e Agimit',
            reason: DeclineReason.KitchenBusy,
            answeredAt: AT,
        };

        const notification = notificationOfDeclinedPart(part);

        expect(notification).toMatchObject({
            id: 'partDeclined-order-1-2',
            event: NotificationEvent.PartDeclined,
            receivedAt: AT,
            orderId: 'order-1',
            restaurantName: 'Zgara e Agimit',
            reason: DeclineReason.KitchenBusy,
        });
    });
});

describe("a sold-out prompt's notification", () => {
    const prompt = SoldOutPrompt.create({
        id: toSoldOutPromptId('prompt-1'),
        orderId: toOrderId('order-1'),
        lineIndex: toCount(0),
        substituteItemId: QOFTE.menuItemId,
        substituteName: 'Margherita',
        substitutePrice: toMoney(900),
        isSubstituteAgeRestricted: false,
        raisedAt: AT,
        answer: null,
        answeredAt: null,
    });

    it('tells of the prompt raised, with the restaurant', () => {
        const notification = notificationOfSoldOut({ prompt, at: AT }, 'Pizzeria Vesa');

        expect(notification).toMatchObject({
            id: 'soldOutPrompt-prompt-1',
            event: NotificationEvent.SoldOutPrompt,
            receivedAt: AT,
            orderId: 'order-1',
            restaurantName: 'Pizzeria Vesa',
        });
    });

    it('is not raised when the prompt is settled with no answer', () => {
        const deadline = prompt.deadline();

        const notification = notificationOfSoldOut({ prompt, at: deadline }, null);

        expect(notification).toBeUndefined();
    });

    it('is not raised for a prompt already answered', () => {
        const answered = prompt.answered(SoldOutAnswer.RemoveItem, AT);

        const notification = notificationOfSoldOut({ prompt: answered, at: AT }, null);

        expect(notification).toBeUndefined();
    });
});

describe("a driver's message's notification", () => {
    it('tells of the message, and opens its order', () => {
        const message = arrival(MessageAuthor.Driver);

        const notification = notificationOfArrival(message);

        const target = notification?.target();
        expect(notification).toMatchObject({
            id: 'driverMessage-message-1',
            event: NotificationEvent.DriverMessage,
            orderId: 'order-1',
            conversationId: null,
        });
        expect(target).toEqual({ kind: 'order', orderId: 'order-1' });
    });

    it('is not raised for a message about no order', () => {
        const message = { ...arrival(MessageAuthor.Driver), orderId: null };

        const notification = notificationOfArrival(message);

        expect(notification).toBeUndefined();
    });
});

describe("a support reply's notification", () => {
    it('tells of the reply, and opens its chat', () => {
        const reply = arrival(MessageAuthor.Support);

        const notification = notificationOfArrival(reply);

        const target = notification?.target();
        expect(notification).toMatchObject({
            id: 'supportReply-message-1',
            event: NotificationEvent.SupportReply,
            receivedAt: AT,
            orderId: 'order-1',
            conversationId: CONVERSATION_ID,
            message: 'Hi, this is Ubigo Support. How can we help?',
        });
        expect(target).toEqual({ kind: 'chat', conversationId: CONVERSATION_ID });
    });

    it("is not raised for the customer's own message", () => {
        const own = arrival(MessageAuthor.Customer);

        const notification = notificationOfArrival(own);

        expect(notification).toBeUndefined();
    });
});
