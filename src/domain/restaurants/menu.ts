import type { List } from 'immutable';

import type { FieldsOf } from '../system/classes/fields-of';
import type { MenuCategory } from './menu-category';
import type { MenuItem } from './menu-item';
import type { MenuItemId } from './menu-item-id';

/** A restaurant's menu: its categories in order, each with its items (REQ-MENU-2). */
export class Menu {
    /** A menu from its categories, which must be there with different IDs, as its items must. */
    static create({ categories }: FieldsOf<Menu>): Menu {
        const categoryIds = categories.map((category) => category.id).toSet();
        const items = categories.flatMap((category) => category.items);
        const itemIds = items.map((item) => item.id).toSet();
        const isValid =
            !categories.isEmpty() &&
            categoryIds.size === categories.size &&
            itemIds.size === items.size;
        if (!isValid) {
            throw new RangeError('A menu needs categories, and categories and items apart.');
        }
        return new Menu(categories);
    }

    declare private readonly brand: never;

    private constructor(
        /** Its categories, in the order they are shown. */
        readonly categories: List<MenuCategory>,
    ) {
        Object.freeze(this);
    }

    /** Every item, category by category. */
    allItems(): List<MenuItem> {
        return this.categories.flatMap((category) => category.items);
    }

    /** One of its items, or `undefined` when it has no item of that ID. */
    item(id: MenuItemId): MenuItem | undefined {
        const items = this.allItems();
        return items.find((item) => item.id === id);
    }
}
