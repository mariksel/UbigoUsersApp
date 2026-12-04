import { describe, expect, it } from 'vitest';

import { toGroupOrderId } from '../group-orders/group-order-id';
import { toConversationId } from '../support/conversation-id';
import { toOrderId } from '../system/ids/order-id';
import { Notification } from './notification';
import { kindOfEvent, NotificationEvent } from './notification-event';
import { NotificationKind } from './notification-kind';
import { NotificationSettings } from './notification-settings';
import {
    chatTarget,
    groupOrderTarget,
    isSameTarget,
    MEMBERSHIP_TARGET,
    orderTarget,
    WALLET_TARGET,
} from './notification-target';
import type { NotificationTarget } from './notification-target';
import {
    fieldsOfNotification,
    SAMPLE_CONVERSATION_ID,
    SAMPLE_GROUP_ORDER_ID,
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
const GROUP_1 = groupOrderTarget(SAMPLE_GROUP_ORDER_ID);
const GROUP_2_ID = toGroupOrderId('group-2');
const GROUP_2 = groupOrderTarget(GROUP_2_ID);

describe('an event', () => {
    it.each([
        [NotificationEvent.OrderAccepted, NotificationKind.OrderUpdates],
        [NotificationEvent.OrderDeclined, NotificationKind.OrderUpdates],
        [NotificationEvent.OrderOnTheWay, NotificationKind.OrderUpdates],
        [NotificationEvent.OrderDelivered, NotificationKind.OrderUpdates],
        [NotificationEvent.SupportReply, NotificationKind.SupportMessages],
        [NotificationEvent.SoldOutPrompt, NotificationKind.OrderUpdates],
        [NotificationEvent.PartDeclined, NotificationKind.OrderUpdates],
        [NotificationEvent.ReadyForPickup, NotificationKind.OrderUpdates],
        [NotificationEvent.ScheduledOrderAccepted, NotificationKind.OrderUpdates],
        [NotificationEvent.DriverMessage, NotificationKind.OrderUpdates],
        [NotificationEvent.ProblemRefunded, NotificationKind.MoneyAndMembership],
        [NotificationEvent.CreditsReceived, NotificationKind.MoneyAndMembership],
        [NotificationEvent.CreditsExpiring, NotificationKind.MoneyAndMembership],
        [NotificationEvent.TrialEnding, NotificationKind.MoneyAndMembership],
        [NotificationEvent.RenewalCharged, NotificationKind.MoneyAndMembership],
        [NotificationEvent.RenewalRefused, NotificationKind.MoneyAndMembership],
        [NotificationEvent.FriendJoined, NotificationKind.GroupOrders],
        [NotificationEvent.GroupOrderPlaced, NotificationKind.GroupOrders],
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
        ['the wallet twice', WALLET_TARGET, WALLET_TARGET, true],
        ['the wallet and the membership', WALLET_TARGET, MEMBERSHIP_TARGET, false],
        ['the same group order', GROUP_1, GROUP_1, true],
        ['different group orders', GROUP_1, GROUP_2, false],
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
        NotificationEvent.SoldOutPrompt,
        NotificationEvent.PartDeclined,
        NotificationEvent.ReadyForPickup,
        NotificationEvent.ScheduledOrderAccepted,
        NotificationEvent.DriverMessage,
        NotificationEvent.ProblemRefunded,
        NotificationEvent.GroupOrderPlaced,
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
        [NotificationEvent.CreditsReceived, WALLET_TARGET],
        [NotificationEvent.CreditsExpiring, WALLET_TARGET],
        [NotificationEvent.TrialEnding, MEMBERSHIP_TARGET],
        [NotificationEvent.RenewalCharged, MEMBERSHIP_TARGET],
        [NotificationEvent.RenewalRefused, MEMBERSHIP_TARGET],
        [NotificationEvent.FriendJoined, GROUP_1],
    ])('about %s opens what it is about', (event, expected) => {
        const notification = sampleNotification(event, 'n-1');

        const target = notification.target();

        expect(target).toEqual(expected);
    });

    it.each([
        ['an order update with no order', NotificationEvent.OrderOnTheWay, { orderId: null }],
        ['an acceptance with no time', NotificationEvent.OrderAccepted, { preparationTime: null }],
        ['a decline with no reason', NotificationEvent.OrderDeclined, { reason: null }],
        ['a reply with no chat', NotificationEvent.SupportReply, { conversationId: null }],
        ['a reply with no message', NotificationEvent.SupportReply, { message: null }],
        [
            'a declined part with no restaurant',
            NotificationEvent.PartDeclined,
            { restaurantName: null },
        ],
        ['a driver message with no text', NotificationEvent.DriverMessage, { message: null }],
        ['a refund with no amount', NotificationEvent.ProblemRefunded, { amount: null }],
        ['a refund with no method', NotificationEvent.ProblemRefunded, { refundMethod: null }],
        ['expiring credits with no date', NotificationEvent.CreditsExpiring, { dueAt: null }],
        ['a trial ending with no date', NotificationEvent.TrialEnding, { dueAt: null }],
        ['a renewal with no amount', NotificationEvent.RenewalCharged, { amount: null }],
        ['a join with no group order', NotificationEvent.FriendJoined, { groupOrderId: null }],
        ['a placed group with no order', NotificationEvent.GroupOrderPlaced, { orderId: null }],
    ])('is refused as %s', (_case, event, change) => {
        const sample = sampleNotification(event, 'n-1');
        const sampleFields = fieldsOfNotification(sample);
        const fields = { ...sampleFields, ...change };

        const making = (): Notification => Notification.create(fields);

        expect(making).toThrow(RangeError);
    });
});

const KINDS = Object.values(NotificationKind);

/** Whether each kind is on, in the order of {@link KINDS}. */
const allowedKinds = (settings: NotificationSettings): readonly boolean[] =>
    KINDS.map((kind) => settings.allows(kind));

describe('the notification settings', () => {
    it('are all on by default', () => {
        const settings = NotificationSettings.defaults;

        const allowed = allowedKinds(settings);

        expect(allowed).toEqual([true, true, true, true]);
    });

    it.each(KINDS)('turn %s off alone', (kind) => {
        const settings = NotificationSettings.defaults;

        const changed = settings.withKind(kind, false);

        const allowed = allowedKinds(changed);
        const expected = KINDS.map((other) => other !== kind);
        expect(allowed).toEqual(expected);
    });

    it('are rebuilt from their fields', () => {
        const fields = {
            isOrderUpdatesOn: false,
            isSupportMessagesOn: true,
            isMoneyAndMembershipOn: false,
            isGroupOrdersOn: true,
        };

        const settings = NotificationSettings.create(fields);

        expect(settings).toMatchObject(fields);
    });
});
