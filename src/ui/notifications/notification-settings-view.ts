import { NotificationKind } from '../../domain/notifications/notification-kind';
import type { NotificationSettings } from '../../domain/notifications/notification-settings';
import { TEXT } from '../system/text/text';

/** One of the two notification settings as the profile shows it (REQ-PROF-4). */
export interface INotificationSettingRow {
    /** Which kind of notification it turns on or off. */
    readonly kind: NotificationKind;
    /** Its name: `Order updates`. */
    readonly title: string;
    /** What it covers. */
    readonly text: string;
    /** Whether it is on. */
    readonly isOn: boolean;
}

/** The two settings, order updates first, as they are kept; both on until they are read. */
export function notificationSettingRows(
    settings: NotificationSettings | undefined,
): readonly INotificationSettingRow[] {
    const words = TEXT.account.profile;
    const isOn = (kind: NotificationKind): boolean => settings?.allows(kind) ?? true;
    return [
        {
            kind: NotificationKind.OrderUpdates,
            title: words.orderUpdates,
            text: words.orderUpdatesText,
            isOn: isOn(NotificationKind.OrderUpdates),
        },
        {
            kind: NotificationKind.SupportMessages,
            title: words.supportMessages,
            text: words.supportMessagesText,
            isOn: isOn(NotificationKind.SupportMessages),
        },
    ];
}
