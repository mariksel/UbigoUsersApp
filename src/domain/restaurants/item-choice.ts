import type { List } from 'immutable';
import { Set } from 'immutable';

import type { FieldsOf } from '../system/classes/fields-of';
import { sumMoney } from '../system/money/money';
import type { Money } from '../system/money/numbers';
import type { Result } from '../system/results/result';
import { fail, succeed } from '../system/results/result';
import { ItemChoiceFailure } from './item-choice-failure';
import type { MenuItem } from './menu-item';
import type { MenuOption } from './menu-option';
import type { OptionGroup } from './option-group';
import type { OptionId } from './option-id';

/** Why a group's chosen options break its rules, or `undefined` when they keep them. */
function groupFailure(group: OptionGroup, chosen: Set<OptionId>): ItemChoiceFailure | undefined {
    const count = group.options.count((option) => chosen.has(option.id));
    if (count < group.minChoices) {
        return ItemChoiceFailure.TooFewOptions;
    }
    return count > group.maxChoices ? ItemChoiceFailure.TooManyOptions : undefined;
}

/** Why a choice of options for an item is refused, or `undefined` when it is valid. */
function choiceFailure(
    item: MenuItem,
    optionIds: readonly OptionId[],
): ItemChoiceFailure | undefined {
    const chosen = Set(optionIds);
    if (!item.isAvailable) {
        return ItemChoiceFailure.Unavailable;
    }
    if (chosen.size !== optionIds.length) {
        return ItemChoiceFailure.RepeatedOption;
    }
    if (optionIds.some((id) => item.option(id) === undefined)) {
        return ItemChoiceFailure.UnknownOption;
    }
    return item.optionGroups
        .map((group) => groupFailure(group, chosen))
        .find((failure) => failure !== undefined);
}

/**
 * A menu item with the options a customer chose, which keep its groups' rules: every required
 * group chosen, and no group over its most (REQ-MENU-5, REQ-MENU-6).
 */
export class ItemChoice {
    /** A choice from its fields, whose options must be a valid choice for the item. */
    static create({ item, options }: FieldsOf<ItemChoice>): ItemChoice {
        const ids = options.map((option) => option.id).toArray();
        const choice = ItemChoice.choose(item, ids);
        if (!choice.isOk) {
            throw new RangeError(`Not a valid choice for ${item.id}: ${choice.code}.`);
        }
        return choice.value;
    }

    /** The item with the options of these IDs, or why they are not a valid choice. */
    static choose(
        item: MenuItem,
        optionIds: readonly OptionId[],
    ): Result<ItemChoice, ItemChoiceFailure> {
        const failure = choiceFailure(item, optionIds);
        if (failure !== undefined) {
            return fail(failure);
        }
        const chosen = Set(optionIds);
        const options = item.optionGroups
            .flatMap((group) => group.options)
            .filter((option) => chosen.has(option.id));
        const choice = new ItemChoice(item, options);
        return succeed(choice);
    }

    declare private readonly brand: never;

    private constructor(
        /** The item chosen. */
        readonly item: MenuItem,
        /** The options chosen, in the menu's order. */
        readonly options: List<MenuOption>,
    ) {
        Object.freeze(this);
    }

    /** The price of one: the item's price and what its options add. */
    unitPrice(): Money {
        const extras = this.options.map((option) => option.extraPrice);
        return sumMoney([this.item.price, ...extras]);
    }
}
