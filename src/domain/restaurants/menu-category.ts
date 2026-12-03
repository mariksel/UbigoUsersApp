import type { List } from 'immutable';

import type { FieldsOf } from '../system/classes/fields-of';
import type { MenuCategoryId } from './menu-category-id';
import type { MenuItem } from './menu-item';

/** A category of a restaurant's menu, such as Pizzas, with its items in order (REQ-MENU-2). */
export class MenuCategory {
    /** A category from its fields, which must have a name and items. */
    static create({ id, name, items }: FieldsOf<MenuCategory>): MenuCategory {
        if (name.trim() === '' || items.isEmpty()) {
            throw new RangeError(`Menu category ${id} needs a name and items.`);
        }
        return new MenuCategory(id, name, items);
    }

    declare private readonly brand: never;

    private constructor(
        /** Which category it is, unique within its menu. */
        readonly id: MenuCategoryId,
        /** What the customer sees, such as "Pizzas". */
        readonly name: string,
        /** Its items, in the order they are shown. */
        readonly items: List<MenuItem>,
    ) {
        Object.freeze(this);
    }
}
