import { describe, expect, it } from 'vitest';

import type { ISmsMessage } from '../../application-core/account/sms-message';
import { SignInCode } from '../../domain/account/sign-in-code';
import { NotificationEvent } from '../../domain/notifications/notification-event';
import {
    fieldsOfNotification,
    sampleNotification,
} from '../../domain/notifications/notification.testing';
import { Notification } from '../../domain/notifications/notification';
import { chatTarget, orderTarget } from '../../domain/notifications/notification-target';
import { toConversationId } from '../../domain/support/conversation-id';
import { PhoneNumber } from '../../domain/system/albania/phone-number';
import { dummyInternational, DummyMobile } from '../../domain/system/albania/dummy-phone-numbers';
import { toOrderId } from '../../domain/system/ids/order-id';
import { Instant } from '../../domain/system/time/instant';
import { BannerTone } from '../system/components/notification-banner/banner';
import {
    DEMO_DATA_RESET_BANNER,
    notificationBanner,
    smsBanner,
    targetLink,
    targetOfUrl,
} from './banners';

const ORDER_ID = toOrderId('order-1');
const CONVERSATION_ID = toConversationId('c-1');
const ORDER = orderTarget(ORDER_ID);
const CHAT = chatTarget(CONVERSATION_ID);

const SMS: ISmsMessage = {
    phoneNumber: PhoneNumber.create({
        international: dummyInternational(DummyMobile.DemoCustomer),
    }),
    code: SignInCode.create({ digits: '482913' }),
    receivedAt: Instant.ofEpochMilliseconds(0),
    isSimulated: true,
};

describe("a notification's banner", () => {
    it.each([
        [
            NotificationEvent.OrderAccepted,
            'Kodra Burger Co. accepted your order',
            'Ready in about 20 min.',
            BannerTone.Normal,
        ],
        [
            NotificationEvent.OrderDeclined,
            'Kodra Burger Co. declined your order',
            'Reason: The kitchen is too busy right now.',
            BannerTone.Error,
        ],
        [
            NotificationEvent.OrderOnTheWay,
            'Your order is on the way',
            'The driver has picked up your order from Kodra Burger Co.',
            BannerTone.Normal,
        ],
        [
            NotificationEvent.OrderDelivered,
            'Your order was delivered',
            'Enjoy your meal from Kodra Burger Co.',
            BannerTone.Normal,
        ],
        [
            NotificationEvent.SupportReply,
            'Ubigo support replied',
            'Hi, this is Ubigo Support. How can we help?',
            BannerTone.Normal,
        ],
    ])('words %s from the catalogue', (event, title, text, tone) => {
        const notification = sampleNotification(event, 'n-1');

        const shown = notificationBanner(notification);

        expect(shown.banner).toEqual({ source: 'Ubigo', time: 'now', title, text, tone });
    });

    it('opens the order an update is about', () => {
        const notification = sampleNotification(NotificationEvent.OrderOnTheWay, 'n-1');

        const shown = notificationBanner(notification);

        expect(shown.link).toBe('/orders/order-1');
    });

    it('opens the chat a support reply is in', () => {
        const notification = sampleNotification(NotificationEvent.SupportReply, 'n-1');

        const shown = notificationBanner(notification);

        expect(shown.link).toBe('/support/conversation-1');
    });

    it('names the restaurant generally when it is not known', () => {
        const sample = sampleNotification(NotificationEvent.OrderAccepted, 'n-1');
        const fields = fieldsOfNotification(sample);
        const notification = Notification.create({ ...fields, restaurantName: null });

        const shown = notificationBanner(notification);

        expect(shown.banner.title).toBe('The restaurant accepted your order');
    });
});

describe('the other banners', () => {
    it('show the fake SMS code as "Demo SMS · simulated", opening nothing', () => {
        const shown = smsBanner(SMS);

        expect(shown.banner).toMatchObject({
            source: 'Demo SMS · simulated',
            title: 'Your Ubigo code is 482913',
        });
        expect(shown.link).toBe('');
    });

    it('say the demo data was reset because it could not be read', () => {
        const { banner, link } = DEMO_DATA_RESET_BANNER;

        expect(banner.title).toBe('The demo data was reset');
        expect(link).toBe('');
    });
});

describe('what a screen shows', () => {
    it.each([
        ['/orders/order-1', ORDER],
        ['/orders/order-1?tab=receipt', ORDER],
        ['/support/c-1', CHAT],
        ['/orders', undefined],
        ['/support', undefined],
        ['/', undefined],
        ['/orders/%20bad', undefined],
    ])('at %s', (url, expected) => {
        const target = targetOfUrl(url);

        expect(target).toEqual(expected);
    });

    it.each([
        [ORDER, '/orders/order-1'],
        [CHAT, '/support/c-1'],
    ])('links %o to %s', (target, expected) => {
        const link = targetLink(target);

        expect(link).toBe(expected);
    });
});
