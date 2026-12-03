import { describe, expect, it } from 'vitest';

import type { IMessageArrival } from '../../application-core/support/message-arrival';
import { NotificationEvent } from '../../domain/notifications/notification-event';
import { DeclineReason } from '../../domain/orders/decline-reason';
import { OrderStatus } from '../../domain/orders/order-status';
import { toConversationId } from '../../domain/support/conversation-id';
import { MessageAuthor } from '../../domain/support/message-author';
import { toMessageId } from '../../domain/support/message-id';
import { Duration } from '../../domain/system/time/duration';
import { Instant } from '../../domain/system/time/instant';
import { snapshotOf } from '../support/stub-orders.testing';
import {
    notificationOfArrival,
    notificationOfOrderChange,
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

    it.each([OrderStatus.AwaitingAcceptance, OrderStatus.Cancelled])(
        'is not raised for %s',
        (status) => {
            const change = changeTo(status);

            const notification = notificationOfOrderChange(change);

            expect(notification).toBeUndefined();
        },
    );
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
