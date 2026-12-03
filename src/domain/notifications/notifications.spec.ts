import { describe, expect, it } from 'vitest';

import { toConversationId } from '../support/conversation-id';
import { toOrderId } from '../system/ids/order-id';
import { Notification } from './notification';
import { kindOfEvent, NotificationEvent } from './notification-event';
import { NotificationKind } from './notification-kind';
import { NotificationSettings } from './notification-settings';
import { chatTarget, isSameTarget, orderTarget } from './notification-target';
import type { NotificationTarget } from './notification-target';
import {
    fieldsOfNotification,
    SAMPLE_CONVERSATION_ID,
    SAMPLE_ORDER_ID,
    sampleNotification,
} from './notification.testing';

const ORDER_1 = orderTarget(SAMPLE_ORDER_ID);
const ORDER_2_ID = toOrderId('order-2');
const ORDER_2 = orderTarget(ORDER_2_ID);
const CHAT_1 = chatTarget(SAMPLE_CONVERSATION_ID);
const CONVERSATION_2_ID = toConversationId('conversation-2');
const CHAT_2 = chatTarget(CONVERSATION_2_ID);
const CONVERSATION_NAMED_AS_ORDER = toConversationId('order-1');
const CHAT_NAMED_AS_ORDER = chatTarget(CONVERSATION_NAMED_AS_ORDER);

describe('an event', () => {
    it.each([
        [NotificationEvent.OrderAccepted, NotificationKind.OrderUpdates],
        [NotificationEvent.OrderDeclined, NotificationKind.OrderUpdates],
        [NotificationEvent.OrderOnTheWay, NotificationKind.OrderUpdates],
        [NotificationEvent.OrderDelivered, NotificationKind.OrderUpdates],
        [NotificationEvent.SupportReply, NotificationKind.SupportMessages],
    ])('%s is of the kind %s', (event, expected) => {
        const kind = kindOfEvent(event);

        expect(kind).toBe(expected);
    });
});

describe('two targets', () => {
    it.each<[string, NotificationTarget, NotificationTarget, boolean]>([
        ['the same order', ORDER_1, ORDER_1, true],
        ['different orders', ORDER_1, ORDER_2, false],
        ['the same chat', CHAT_1, CHAT_1, true],
        ['different chats', CHAT_1, CHAT_2, false],
        ['an order and a chat of the same ID', ORDER_1, CHAT_NAMED_AS_ORDER, false],
        ['a chat and an order of the same ID', CHAT_NAMED_AS_ORDER, ORDER_1, false],
    ])('are the same or not when %s', (_case, first, second, isExpected) => {
        const isSame = isSameTarget(first, second);

        expect(isSame).toBe(isExpected);
    });
});

describe('a notification', () => {
    it('is unread when received', () => {
        const notification = sampleNotification(NotificationEvent.OrderOnTheWay, 'n-1');

        expect(notification.isRead).toBe(false);
    });

    it('is read once tapped, keeping the rest', () => {
        const notification = sampleNotification(NotificationEvent.OrderAccepted, 'n-1');

        const read = notification.asRead();

        const fields = fieldsOfNotification(notification);
        expect(read).toMatchObject({ ...fields, isRead: true });
        expect(notification.isRead).toBe(false);
    });

    it.each([
        NotificationEvent.OrderAccepted,
        NotificationEvent.OrderDeclined,
        NotificationEvent.OrderOnTheWay,
        NotificationEvent.OrderDelivered,
    ])('about the order event %s opens the order', (event) => {
        const notification = sampleNotification(event, 'n-1');

        const target = notification.target();

        expect(target).toEqual(ORDER_1);
    });

    it('about a support reply opens the chat, of the kind support messages', () => {
        const notification = sampleNotification(NotificationEvent.SupportReply, 'n-1');

        const target = notification.target();
        const kind = notification.kind();

        expect(target).toEqual(CHAT_1);
        expect(kind).toBe(NotificationKind.SupportMessages);
    });

    it.each([
        ['an order update with no order', NotificationEvent.OrderOnTheWay, { orderId: null }],
        ['an acceptance with no time', NotificationEvent.OrderAccepted, { preparationTime: null }],
        ['a decline with no reason', NotificationEvent.OrderDeclined, { reason: null }],
        ['a reply with no chat', NotificationEvent.SupportReply, { conversationId: null }],
        ['a reply with no message', NotificationEvent.SupportReply, { message: null }],
    ])('is refused as %s', (_case, event, change) => {
        const sample = sampleNotification(event, 'n-1');
        const sampleFields = fieldsOfNotification(sample);
        const fields = { ...sampleFields, ...change };

        const making = (): Notification => Notification.create(fields);

        expect(making).toThrow(RangeError);
    });
});

describe('the notification settings', () => {
    it('are both on by default', () => {
        const settings = NotificationSettings.defaults;

        const isOrderOn = settings.allows(NotificationKind.OrderUpdates);
        const isSupportOn = settings.allows(NotificationKind.SupportMessages);

        expect([isOrderOn, isSupportOn]).toEqual([true, true]);
    });

    it.each([NotificationKind.OrderUpdates, NotificationKind.SupportMessages])(
        'turn %s off alone',
        (kind) => {
            const settings = NotificationSettings.defaults;

            const changed = settings.withKind(kind, false);

            const isOrderOn = changed.allows(NotificationKind.OrderUpdates);
            const isSupportOn = changed.allows(NotificationKind.SupportMessages);
            expect(isOrderOn).toBe(kind !== NotificationKind.OrderUpdates);
            expect(isSupportOn).toBe(kind !== NotificationKind.SupportMessages);
        },
    );

    it('are rebuilt from their fields', () => {
        const fields = { isOrderUpdatesOn: false, isSupportMessagesOn: true };

        const settings = NotificationSettings.create(fields);

        expect(settings).toMatchObject(fields);
    });
});
