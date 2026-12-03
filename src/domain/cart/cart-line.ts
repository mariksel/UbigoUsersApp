import type { List } from 'immutable';

import type { FieldsOf } from '../system/classes/fields-of';
import type { Count } from '../system/math/math';
import { multiplyMoney, sumMoney } from '../system/money/money';
import type { Money } from '../system/money/numbers';
import type { Illustration } from '../restaurants/illustration';
import type { ItemChoice } from '../restaurants/item-choice';
import type { MenuItemId } from '../restaurants/menu-item-id';
import type { MenuOption } from '../restaurants/menu-option';

/**
 * One line of the cart: a menu item with its chosen options, how many, and the prices the menu
 * showed (docs/design/modules/cart.md). The same item with the same options is one line.
 */
export class CartLine {
    /** A line from its fields, which must have a name and a quantity of at least one. */
    static create(fields: FieldsOf<CartLine>): CartLine {
        const { menuItemId, name, quantity, options } = fields;
        const optionIds = options.map((option) => option.id).toSet();
        if (name.trim() === '' || quantity < 1 || optionIds.size !== options.size) {
            throw new RangeError(
                `Cart line for ${menuItemId} needs a name, a quantity and options apart.`,
            );
        }
        return new CartLine(
            menuItemId,
            name,
            fields.illustration,
            fields.price,
            options,
            quantity,
        );
    }

    /** A line for a choice of an item and its options, at the menu's prices. */
    static ofChoice(choice: ItemChoice, quantity: Count): CartLine {
        const { item } = choice;
        return CartLine.create({
            menuItemId: item.id,
            name: item.name,
            illustration: item.illustration,
            price: item.price,
            options: choice.options,
            quantity,
        });
    }

    declare private readonly brand: never;

    private constructor(
        /** The menu item. */
        readonly menuItemId: MenuItemId,
        /** The item's name, as the menu showed it. */
        readonly name: string,
        /** The item's placeholder picture, or `null` when it has none. */
        readonly illustration: Illustration | null,
        /** The item's price before options, as the menu showed it. */
        readonly price: Money,
        /** The options chosen, with what each added, as the menu showed them. */
        readonly options: List<MenuOption>,
        /** How many, at least one. */
        readonly quantity: Count,
    ) {
        Object.freeze(this);
    }

    /**
     * What tells this line apart in its cart: the item and its options, whatever their order.
     * Lines are tracked by it on screen.
     */
    key(): string {
        const optionIds = this.options
            .map((option) => option.id)
            .sort()
            .join(',');
        return `${this.menuItemId}|${optionIds}`;
    }

    /** The price of one: the item's price and what its options add. */
    unitPrice(): Money {
        const extras = this.options.map((option) => option.extraPrice);
        return sumMoney([this.price, ...extras]);
    }

    /** The price of the whole line: one's price times the quantity. */
    linePrice(): Money {
        const unitPrice = this.unitPrice();
        return multiplyMoney(unitPrice, this.quantity);
    }

    /** This line with another quantity, of at least one. */
    withQuantity(quantity: Count): CartLine {
        return CartLine.create({
            menuItemId: this.menuItemId,
            name: this.name,
            illustration: this.illustration,
            price: this.price,
            options: this.options,
            quantity,
        });
    }
}
