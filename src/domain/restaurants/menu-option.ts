import type { FieldsOf } from '../system/classes/fields-of';
import type { Money } from '../system/money/numbers';
import type { OptionId } from './option-id';

/** One option of a menu item, such as "Medium · 30 cm" or "Olives", and what it adds. */
export class MenuOption {
    /** An option from its fields, which must have a name. */
    static create({ id, name, extraPrice }: FieldsOf<MenuOption>): MenuOption {
        if (name.trim() === '') {
            throw new RangeError(`Option ${id} has no name.`);
        }
        return new MenuOption(id, name, extraPrice);
    }

    declare private readonly brand: never;

    private constructor(
        /** Which option it is, unique within its item. */
        readonly id: OptionId,
        /** What the customer sees, such as "Medium · 30 cm". */
        readonly name: string,
        /** What choosing it adds to the item's price; no money adds nothing. */
        readonly extraPrice: Money,
    ) {
        Object.freeze(this);
    }
}
