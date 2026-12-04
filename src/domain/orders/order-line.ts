import type { List } from 'immutable';

import type { FieldsOf } from '../system/classes/fields-of';
import type { Count } from '../system/math/math';
import { multiplyMoney, sumMoney } from '../system/money/money';
import type { Money } from '../system/money/numbers';
import type { ItemChoice } from '../restaurants/item-choice';
import type { MenuItemId } from '../restaurants/menu-item-id';
import type { MenuOption } from '../restaurants/menu-option';

/**
 * One line of a placed order: a menu item with its chosen options and quantity, at the prices
 * the backend charged, which the receipt shows (REQ-AFT-2).
 */
export class OrderLine {
    /** A line from its fields, which must have a name and a quantity of at least one. */
    static create(fields: FieldsOf<OrderLine>): OrderLine {
        const { menuItemId, name, quantity, options } = fields;
        const optionIds = options.map((option) => option.id).toSet();
        if (name.trim() === '' || quantity < 1 || optionIds.size !== options.size) {
            throw new RangeError(
                `Order line for ${menuItemId} needs a name, a quantity and options apart.`,
            );
        }
        return new OrderLine(
            menuItemId,
            name,
            fields.price,
            options,
            quantity,
            fields.isAgeRestricted,
        );
    }

    /** A line for a choice of an item and its options, at the menu's current prices. */
    static ofChoice(choice: ItemChoice, quantity: Count): OrderLine {
        const { item } = choice;
        return OrderLine.create({
            menuItemId: item.id,
            name: item.name,
            price: item.price,
            options: choice.options,
            quantity,
            isAgeRestricted: item.isAgeRestricted(),
        });
    }

    declare private readonly brand: never;

    private constructor(
        /** The menu item. */
        readonly menuItemId: MenuItemId,
        /** The item's name when it was ordered. */
        readonly name: string,
        /** The item's price before options when it was ordered. */
        readonly price: Money,
        /** The options chosen, each with what it added, in the menu's order. */
        readonly options: List<MenuOption>,
        /** How many, at least one. */
        readonly quantity: Count,
        /**
         * Whether the item is marked 18+, as alcohol and tobacco are, so the mark comes with it
         * on the quote and the order as on the menu (FND-87).
         */
        readonly isAgeRestricted: boolean,
    ) {
        Object.freeze(this);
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
}
