import { describe, expect, it } from 'vitest';

import { Notification } from '../../domain/notifications/notification';
import { NotificationEvent } from '../../domain/notifications/notification-event';
import {
    fieldsOfNotification,
    sampleNotification,
} from '../../domain/notifications/notification.testing';
import { RefundMethod } from '../../domain/problem-reports/refund-method';
import { BannerTone } from '../system/components/notification-banner/banner';
import { notificationWords } from './notification-words';

const { Normal, Error: Bad } = BannerTone;
const BUSY = 'Reason: The kitchen is too busy right now.';

describe("a notification's words", () => {
    it.each([
        [
            NotificationEvent.OrderAccepted,
            'Kodra Burger Co. accepted your order',
            'Ready in about 20 min.',
            Normal,
        ],
        [NotificationEvent.OrderDeclined, 'Kodra Burger Co. declined your order', BUSY, Bad],
        [
            NotificationEvent.OrderOnTheWay,
            'Your order is on the way',
            'The driver has picked up your order from Kodra Burger Co.',
            Normal,
        ],
        [
            NotificationEvent.OrderDelivered,
            'Your order was delivered',
            'Enjoy your meal from Kodra Burger Co.',
            Normal,
        ],
        [
            NotificationEvent.SupportReply,
            'Ubigo support replied',
            'Hi, this is Ubigo Support. How can we help?',
            Normal,
        ],
        [
            NotificationEvent.SoldOutPrompt,
            'Kodra Burger Co. ran out of an item',
            'Choose the substitute, remove the item, or cancel, within 5 minutes.',
            Normal,
        ],
        [
            NotificationEvent.PartDeclined,
            'Kodra Burger Co. declined its part of your order',
            `${BUSY} The rest of your order goes ahead.`,
            Bad,
        ],
        [
            NotificationEvent.ReadyForPickup,
            'Your order is ready for pickup',
            'Collect it at Kodra Burger Co.',
            Normal,
        ],
        [
            NotificationEvent.ScheduledOrderAccepted,
            'Kodra Burger Co. accepted your scheduled order',
            'It is planned for the start of your time slot.',
            Normal,
        ],
        [NotificationEvent.DriverMessage, 'Your driver sent a message', 'I am outside.', Normal],
        [
            NotificationEvent.ProblemRefunded,
            'Your refund was given',
            '500 ALL was added to your credits.',
            Normal,
        ],
        [
            NotificationEvent.CreditsReceived,
            'You received 500 ALL in credits',
            'They are in your wallet.',
            Normal,
        ],
        [
            NotificationEvent.CreditsExpiring,
            '500 ALL of your credits expire soon',
            'They expire on 8 Jan.',
            Normal,
        ],
        [
            NotificationEvent.TrialEnding,
            'Your free trial ends in 2 days',
            'It ends on 8 Jan.',
            Normal,
        ],
        [
            NotificationEvent.RenewalCharged,
            'Your membership was renewed',
            '500 ALL was charged to your card.',
            Normal,
        ],
        [
            NotificationEvent.RenewalRefused,
            'Your membership could not be renewed',
            'Your card was refused. We will try again for 3 days.',
            Bad,
        ],
        [
            NotificationEvent.FriendJoined,
            'Arta joined your group order',
            'They can now add their items.',
            Normal,
        ],
        [
            NotificationEvent.GroupOrderPlaced,
            'Arta placed your group order',
            'Follow it on the order page.',
            Normal,
        ],
    ])('words %s', (event, title, text, tone) => {
        const notification = sampleNotification(event, 'n-1');

        const words = notificationWords(notification);

        expect(words).toEqual({ title, text, tone });
    });

    it('says a refund to the card is on its way back', () => {
        const sample = sampleNotification(NotificationEvent.ProblemRefunded, 'n-1');
        const fields = fieldsOfNotification(sample);
        const toCard = Notification.create({ ...fields, refundMethod: RefundMethod.Card });

        const words = notificationWords(toCard);

        expect(words.text).toBe('500 ALL is on its way back to your card.');
    });

    it.each([
        [NotificationEvent.FriendJoined, 'A friend joined your group order'],
        [NotificationEvent.GroupOrderPlaced, 'The host placed your group order'],
    ])('names no one in %s when the name is not known', (event, title) => {
        const sample = sampleNotification(event, 'n-1');
        const fields = fieldsOfNotification(sample);
        const unnamed = Notification.create({ ...fields, personName: null });

        const words = notificationWords(unnamed);

        expect(words.title).toBe(title);
    });

    it('names the restaurant generally when it is not known', () => {
        const sample = sampleNotification(NotificationEvent.SoldOutPrompt, 'n-1');
        const fields = fieldsOfNotification(sample);
        const unnamed = Notification.create({ ...fields, restaurantName: null });

        const words = notificationWords(unnamed);

        expect(words.title).toBe('The restaurant ran out of an item');
    });

    it.each([
        [
            NotificationEvent.OrderOnTheWay,
            'The driver has picked up your order from Pizzeria Vesa.',
        ],
        [NotificationEvent.OrderDelivered, 'Enjoy your meal from Pizzeria Vesa.'],
        [NotificationEvent.ReadyForPickup, 'Collect it at Pizzeria Vesa.'],
    ])('ends %s with one full stop after a name with none', (event, text) => {
        const sample = sampleNotification(event, 'n-1');
        const fields = fieldsOfNotification(sample);
        const named = Notification.create({ ...fields, restaurantName: 'Pizzeria Vesa' });

        const words = notificationWords(named);

        expect(words.text).toBe(text);
    });
});
