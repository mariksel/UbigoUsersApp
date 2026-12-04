import { describe, expect, it } from 'vitest';

import { NotificationKind } from '../../domain/notifications/notification-kind';
import { NotificationSettings } from '../../domain/notifications/notification-settings';
import { notificationSettingRows } from './notification-settings-view';

describe('the notification settings rows', () => {
    it('show order updates, support messages, money and membership, then group orders', () => {
        const rows = notificationSettingRows(NotificationSettings.defaults);

        const titles = rows.map((row) => row.title);
        expect(titles).toEqual([
            'Order updates',
            'Support messages',
            'Money and membership',
            'Group orders',
        ]);
    });

    it('show every setting on before the settings are read', () => {
        const rows = notificationSettingRows(undefined);

        const states = rows.map((row) => row.isOn);
        expect(states).toEqual([true, true, true, true]);
    });

    it('say what each setting covers', () => {
        const rows = notificationSettingRows(undefined);

        const texts = rows.map((row) => row.text);
        expect(texts).toEqual([
            'When the restaurant accepts, the driver sets off, and more.',
            'When Ubigo support replies to you.',
            'Credits, refunds, and your membership trial and renewals.',
            'When a friend joins your group order, or the host places it.',
        ]);
    });

    it('show a setting that is off', () => {
        const settings = NotificationSettings.defaults
            .withKind(NotificationKind.SupportMessages, false)
            .withKind(NotificationKind.GroupOrders, false);

        const rows = notificationSettingRows(settings);

        const states = rows.map((row) => row.isOn);
        expect(states).toEqual([true, false, true, false]);
    });
});
