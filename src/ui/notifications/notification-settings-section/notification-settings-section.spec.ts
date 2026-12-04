import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';

import { NotificationSettingsStore } from '../../../application-core/notifications/notification-settings-store';
import { MemoryNotificationSettingsStore } from '../../../application/notifications/notification-ports.testing';
import { NotificationKind } from '../../../domain/notifications/notification-kind';
import { NotificationSettings } from '../../../domain/notifications/notification-settings';
import { NotificationSettingsSection } from './notification-settings-section';

async function rendered(settings: NotificationSettings): Promise<HTMLButtonElement[]> {
    const store = new MemoryNotificationSettingsStore();
    void store.save(settings);
    TestBed.configureTestingModule({
        providers: [{ provide: NotificationSettingsStore, useValue: store }],
    });
    const fixture = TestBed.createComponent(NotificationSettingsSection);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    return [...element.querySelectorAll('button')];
}

describe('the notification settings', () => {
    it('show every setting, inactive', async () => {
        const switches = await rendered(NotificationSettings.defaults);

        const names = switches.map((button) => button.getAttribute('aria-label'));
        const isDisabled = switches.map((button) => button.disabled);
        expect(names).toEqual([
            'Order updates',
            'Support messages',
            'Money and membership',
            'Group orders',
        ]);
        expect(isDisabled).toEqual([true, true, true, true]);
    });

    it('show which are on, as kept on the device', async () => {
        const settings = NotificationSettings.defaults.withKind(
            NotificationKind.OrderUpdates,
            false,
        );

        const switches = await rendered(settings);

        const states = switches.map((button) => button.getAttribute('aria-checked'));
        expect(states).toEqual(['false', 'true', 'true', 'true']);
    });
});
