import { describe, expect, it } from 'vitest';

import { NotificationEvent } from '../../domain/notifications/notification-event';
import { sampleNotification } from '../../domain/notifications/notification.testing';
import { upgradedRecord } from '../system/fake-backend/record-upgrade';
import {
    fromPersistedNotification,
    NOTIFICATIONS_STORE,
    toPersistedNotification,
} from './indexed-db-notification-list-store';
import { NOTIFICATION_SETTINGS_STORE } from './indexed-db-notification-settings-store';
import { isPersistedNotification, refundMethodOf } from './persisted-notification';

/** A version 1 notification, as an earlier release kept it. */
const VERSION_ONE_NOTIFICATION = Object.freeze({
    schemaVersion: 1,
    id: 'orderOnTheWay-order-1',
    event: NotificationEvent.OrderOnTheWay,
    receivedAt: '2026-12-04T10:00:00.000Z',
    orderId: 'order-1',
    conversationId: null,
    restaurantName: 'Kodra Burger Co.',
    preparationMilliseconds: null,
    reason: null,
    message: null,
    isRead: false,
});

/** Version 1 settings, as an earlier release kept them. */
const VERSION_ONE_SETTINGS = Object.freeze({
    schemaVersion: 1,
    key: 'settings',
    isOrderUpdatesOn: false,
    isSupportMessagesOn: true,
});

describe('a kept notification', () => {
    it('of version 1 is read with none of the newer details', () => {
        const upgraded = upgradedRecord(VERSION_ONE_NOTIFICATION, NOTIFICATIONS_STORE);

        expect(upgraded).toEqual({
            record: {
                ...VERSION_ONE_NOTIFICATION,
                schemaVersion: 2,
                amount: null,
                dueAt: null,
                personName: null,
                groupOrderId: null,
                refundMethod: null,
            },
            wasMigrated: true,
        });
    });

    it.each([
        NotificationEvent.ProblemRefunded,
        NotificationEvent.CreditsExpiring,
        NotificationEvent.FriendJoined,
        NotificationEvent.GroupOrderPlaced,
        NotificationEvent.PartDeclined,
    ])('about %s comes back as it was kept', (event) => {
        const notification = sampleNotification(event, 'n-1', 5);

        const record = toPersistedNotification(notification);
        const kept = fromPersistedNotification(record);
        const isValid = isPersistedNotification(record);

        expect(isValid).toBe(true);
        expect(kept).toEqual(notification);
    });

    it.each([
        ['an amount below zero', { amount: -1 }],
        ['a due time that is not a time', { dueAt: 'soon' }],
        ['an unknown refund method', { refundMethod: 'cash' }],
        ['a name that is not text', { personName: 7 }],
    ])('is not one with %s', (_case, change) => {
        const sample = sampleNotification(NotificationEvent.CreditsExpiring, 'n-1');
        const record = toPersistedNotification(sample);

        const isRecord = isPersistedNotification({ ...record, ...change });

        expect(isRecord).toBe(false);
    });

    it('with an unknown refund method is a bug', () => {
        const reading = (): unknown => refundMethodOf('cash');

        expect(reading).toThrow();
    });
});

describe('kept notification settings', () => {
    it('of version 1 keep their two settings and turn the two added since on', () => {
        const upgraded = upgradedRecord(VERSION_ONE_SETTINGS, NOTIFICATION_SETTINGS_STORE);

        expect(upgraded).toEqual({
            record: {
                ...VERSION_ONE_SETTINGS,
                schemaVersion: 2,
                isMoneyAndMembershipOn: true,
                isGroupOrdersOn: true,
            },
            wasMigrated: true,
        });
    });
});
