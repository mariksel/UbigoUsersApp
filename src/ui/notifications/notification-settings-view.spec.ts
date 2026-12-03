import { describe, expect, it } from 'vitest';

import { NotificationKind } from '../../domain/notifications/notification-kind';
import { NotificationSettings } from '../../domain/notifications/notification-settings';
import { notificationSettingRows } from './notification-settings-view';

describe('the notification settings rows', () => {
    it('show order updates, then support messages', () => {
        const rows = notificationSettingRows(NotificationSettings.defaults);

        const titles = rows.map((row) => row.title);
        expect(titles).toEqual(['Order updates', 'Support messages']);
    });

    it('show both on before the settings are read', () => {
        const rows = notificationSettingRows(undefined);

        const states = rows.map((row) => row.isOn);
        expect(states).toEqual([true, true]);
    });

    it('show a setting that is off', () => {
        const settings = NotificationSettings.defaults.withKind(
            NotificationKind.SupportMessages,
            false,
        );

        const rows = notificationSettingRows(settings);

        const states = rows.map((row) => row.isOn);
        expect(states).toEqual([true, false]);
    });
});
