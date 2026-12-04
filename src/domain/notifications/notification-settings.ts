import type { FieldsOf } from '../system/classes/fields-of';
import { unreachable } from '../system/validation/unreachable';
import { NotificationKind } from './notification-kind';

/**
 * The customer's notification settings, one for each kind, kept on the device and on by default:
 * a kind that is turned off raises no banner and is not listed (REQ-PROF-4, REQ-NOT-5). Money and
 * membership, and group orders, were added with the extended features (FND-100, answering U193).
 */
export class NotificationSettings {
    /** Every kind on, as on first launch. */
    static readonly defaults = new NotificationSettings(true, true, true, true);

    /** Settings from whether each kind is on. */
    static create(fields: FieldsOf<NotificationSettings>): NotificationSettings {
        return new NotificationSettings(
            fields.isOrderUpdatesOn,
            fields.isSupportMessagesOn,
            fields.isMoneyAndMembershipOn,
            fields.isGroupOrdersOn,
        );
    }

    declare private readonly brand: never;

    private constructor(
        /** Whether order status changes and driver messages notify. */
        readonly isOrderUpdatesOn: boolean,
        /** Whether support replies notify. */
        readonly isSupportMessagesOn: boolean,
        /** Whether credits, refunds and the membership notify. */
        readonly isMoneyAndMembershipOn: boolean,
        /** Whether group order news notifies. */
        readonly isGroupOrdersOn: boolean,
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
            case NotificationKind.MoneyAndMembership:
                return this.isMoneyAndMembershipOn;
            case NotificationKind.GroupOrders:
                return this.isGroupOrdersOn;
            default:
                return unreachable(kind);
        }
    }

    /** The same settings with one kind turned on or off. */
    withKind(kind: NotificationKind, isOn: boolean): NotificationSettings {
        const fields = this.fields();
        switch (kind) {
            case NotificationKind.OrderUpdates:
                return NotificationSettings.create({ ...fields, isOrderUpdatesOn: isOn });
            case NotificationKind.SupportMessages:
                return NotificationSettings.create({ ...fields, isSupportMessagesOn: isOn });
            case NotificationKind.MoneyAndMembership:
                return NotificationSettings.create({ ...fields, isMoneyAndMembershipOn: isOn });
            case NotificationKind.GroupOrders:
                return NotificationSettings.create({ ...fields, isGroupOrdersOn: isOn });
            default:
                return unreachable(kind);
        }
    }

    private fields(): FieldsOf<NotificationSettings> {
        return {
            isOrderUpdatesOn: this.isOrderUpdatesOn,
            isSupportMessagesOn: this.isSupportMessagesOn,
            isMoneyAndMembershipOn: this.isMoneyAndMembershipOn,
            isGroupOrdersOn: this.isGroupOrdersOn,
        };
    }
}
