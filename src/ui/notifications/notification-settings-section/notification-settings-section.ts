import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import type { OnInit } from '@angular/core';

import { NotificationSettingsStore } from '../../../application-core/notifications/notification-settings-store';
import type { NotificationSettings } from '../../../domain/notifications/notification-settings';
import { Switch } from '../../system/components/switch/switch';
import { TEXT } from '../../system/text/text';
import { notificationSettingRows } from '../notification-settings-view';
import type { INotificationSettingRow } from '../notification-settings-view';

/**
 * The notification settings, order updates, support messages, money and membership, and group
 * orders, which Notifications adds to the profile (REQ-PROF-4, FND-100). They are kept on the
 * device, so they show signed in or not; turning them on and off comes in I03, so the switches
 * are shown but inactive.
 */
@Component({
    selector: 'app-notification-settings-section',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [Switch],
    templateUrl: './notification-settings-section.html',
    styleUrl: './notification-settings-section.css',
})
export class NotificationSettingsSection implements OnInit {
    private readonly store = inject(NotificationSettingsStore);
    private readonly settings = signal<NotificationSettings | undefined>(undefined);
    protected readonly heading = TEXT.account.profile.notifications;
    protected readonly rows = computed((): readonly INotificationSettingRow[] => {
        const settings = this.settings();
        return notificationSettingRows(settings);
    });

    ngOnInit(): void {
        void this.load();
    }

    private async load(): Promise<void> {
        const settings = await this.store.read();
        this.settings.set(settings);
    }
}
