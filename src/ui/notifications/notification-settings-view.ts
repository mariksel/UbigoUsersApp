import { NotificationKind } from '../../domain/notifications/notification-kind';
import type { NotificationSettings } from '../../domain/notifications/notification-settings';
import { unreachable } from '../../domain/system/validation/unreachable';
import { TEXT } from '../system/text/text';

/** One of the notification settings as the profile shows it (REQ-PROF-4). */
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

/** The settings, one for each kind, in the order the profile lists them. */
const KINDS: readonly NotificationKind[] = [
    NotificationKind.OrderUpdates,
    NotificationKind.SupportMessages,
    NotificationKind.MoneyAndMembership,
    NotificationKind.GroupOrders,
];

/** A kind's name and what it covers, from the text catalogue. */
function wordsOf(kind: NotificationKind): Pick<INotificationSettingRow, 'title' | 'text'> {
    const words = TEXT.account.profile;
    switch (kind) {
        case NotificationKind.OrderUpdates:
            return { title: words.orderUpdates, text: words.orderUpdatesText };
        case NotificationKind.SupportMessages:
            return { title: words.supportMessages, text: words.supportMessagesText };
        case NotificationKind.MoneyAndMembership:
            return { title: words.moneyAndMembership, text: words.moneyAndMembershipText };
        case NotificationKind.GroupOrders:
            return { title: words.groupOrders, text: words.groupOrdersText };
        default:
            return unreachable(kind);
    }
}

/**
 * The settings, order updates first, then support messages, money and membership, and group
 * orders (FND-100, answering U193), as they are kept; all on until they are read.
 */
export const notificationSettingRows = (
    settings: NotificationSettings | undefined,
): readonly INotificationSettingRow[] =>
    KINDS.map((kind) => ({
        kind,
        ...wordsOf(kind),
        isOn: settings?.allows(kind) ?? true,
    }));
