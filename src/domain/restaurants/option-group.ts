import type { List } from 'immutable';

import type { FieldsOf } from '../system/classes/fields-of';
import type { Count } from '../system/math/math';
import type { MenuOption } from './menu-option';
import type { OptionGroupId } from './option-group-id';

/**
 * A group of a menu item's options, such as Size or Extras: required or optional, single or
 * multiple choice, with the fewest and the most options a customer may choose (REQ-MENU-5).
 */
export class OptionGroup {
    /**
     * A group from its fields. It must have a name and options with different IDs, and allow from
     * its fewest to its most choices, with at least one and no more than it has options.
     */
    static create({
        id,
        name,
        minChoices,
        maxChoices,
        options,
    }: FieldsOf<OptionGroup>): OptionGroup {
        const ids = options.map((option) => option.id).toSet();
        const isValid =
            name.trim() !== '' &&
            ids.size === options.size &&
            maxChoices >= 1 &&
            minChoices <= maxChoices &&
            maxChoices <= options.size;
        if (!isValid) {
            throw new RangeError(`Option group ${id} is not a valid choice of its options.`);
        }
        return new OptionGroup(id, name, minChoices, maxChoices, options);
    }

    declare private readonly brand: never;

    private constructor(
        /** Which group it is, unique within its item. */
        readonly id: OptionGroupId,
        /** What the customer sees, such as "Size". */
        readonly name: string,
        /** The fewest options to choose: 0 for an optional group. */
        readonly minChoices: Count,
        /** The most options to choose: 1 for a single choice. */
        readonly maxChoices: Count,
        /** The options, in the order they are shown. */
        readonly options: List<MenuOption>,
    ) {
        Object.freeze(this);
    }

    /** Whether at least one option must be chosen. */
    isRequired(): boolean {
        return this.minChoices > 0;
    }

    /** Whether only one option can be chosen, as for a size. */
    isSingleChoice(): boolean {
        return this.maxChoices === 1;
    }
}
