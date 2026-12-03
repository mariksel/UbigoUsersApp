import type { FieldsOf } from '../system/classes/fields-of';
import { unreachable } from '../system/validation/unreachable';
import { NotificationKind } from './notification-kind';

/**
 * The customer's two notification settings, kept on the device and on by default: a kind that is
 * turned off raises no banner and is not listed (REQ-PROF-4, REQ-NOT-5).
 */
export class NotificationSettings {
    /** Both kinds on, as on first launch. */
    static readonly defaults = new NotificationSettings(true, true);

    /** Settings from whether each kind is on. */
    static create(fields: FieldsOf<NotificationSettings>): NotificationSettings {
        return new NotificationSettings(fields.isOrderUpdatesOn, fields.isSupportMessagesOn);
    }

    declare private readonly brand: never;

    private constructor(
        /** Whether order status changes notify. */
        readonly isOrderUpdatesOn: boolean,
        /** Whether support replies notify. */
        readonly isSupportMessagesOn: boolean,
    ) {
        Object.freeze(this);
    }

    /** Whether a kind of notification is on. */
    allows(kind: NotificationKind): boolean {
        switch (kind) {
            case NotificationKind.OrderUpdates:
                return this.isOrderUpdatesOn;
            case NotificationKind.SupportMessages:
                return this.isSupportMessagesOn;
            default:
                return unreachable(kind);
        }
    }

    /** The same settings with one kind turned on or off. */
    withKind(kind: NotificationKind, isOn: boolean): NotificationSettings {
        switch (kind) {
            case NotificationKind.OrderUpdates:
                return new NotificationSettings(isOn, this.isSupportMessagesOn);
            case NotificationKind.SupportMessages:
                return new NotificationSettings(this.isOrderUpdatesOn, isOn);
            default:
                return unreachable(kind);
        }
    }
}
