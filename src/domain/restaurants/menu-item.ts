import type { List } from 'immutable';

import type { FieldsOf } from '../system/classes/fields-of';
import type { Money } from '../system/money/numbers';
import type { Illustration } from './illustration';
import type { MenuItemId } from './menu-item-id';
import type { MenuOption } from './menu-option';
import type { OptionGroup } from './option-group';
import type { OptionId } from './option-id';

/**
 * Something a customer can order from a menu: its name, a short description, its price in ALL,
 * a picture when it has one, and its option groups (REQ-MENU-3 to REQ-MENU-5). An item the
 * restaurant marked unavailable is shown but cannot be ordered (REQ-MENU-7).
 */
export class MenuItem {
    /** An item from its fields. It must have a name, and its groups and options different IDs. */
    static create(fields: FieldsOf<MenuItem>): MenuItem {
        const { id, name, optionGroups } = fields;
        const groupIds = optionGroups.map((group) => group.id).toSet();
        const options = optionGroups.flatMap((group) => group.options);
        const optionIds = options.map((option) => option.id).toSet();
        const isValid =
            name.trim() !== '' &&
            groupIds.size === optionGroups.size &&
            optionIds.size === options.size;
        if (!isValid) {
            throw new RangeError(`Menu item ${id} needs a name, and groups and options apart.`);
        }
        return new MenuItem(
            id,
            name,
            fields.description,
            fields.price,
            fields.illustration,
            optionGroups,
            fields.isAvailable,
        );
    }

    declare private readonly brand: never;

    private constructor(
        /** Which item it is, unique within its restaurant's menu. */
        readonly id: MenuItemId,
        /** What the customer sees, such as "Pepperoni pizza". */
        readonly name: string,
        /** A short description, such as its ingredients. */
        readonly description: string,
        /** Its price before options, in ALL. */
        readonly price: Money,
        /** Its placeholder picture, or `null` when it has none. */
        readonly illustration: Illustration | null,
        /** Its option groups, in the order they are shown; none for an item with no options. */
        readonly optionGroups: List<OptionGroup>,
        /** Whether it can be ordered now; the restaurant marks an item unavailable. */
        readonly isAvailable: boolean,
    ) {
        Object.freeze(this);
    }

    /** Whether it has options to choose. */
    hasOptions(): boolean {
        return !this.optionGroups.isEmpty();
    }

    /** One of its options, or `undefined` when it has no option of that ID. */
    option(id: OptionId): MenuOption | undefined {
        return this.optionGroups
            .flatMap((group) => group.options)
            .find((option) => option.id === id);
    }
}
