import { ItemChoice } from '../../domain/restaurants/item-choice';
import type { MenuItem } from '../../domain/restaurants/menu-item';
import type { OptionGroup } from '../../domain/restaurants/option-group';
import type { OptionId } from '../../domain/restaurants/option-id';
import { sumMoney } from '../../domain/system/money/money';
import type { Money } from '../../domain/system/money/numbers';
import { OptionChoice } from '../system/components/option-selector/option-group-view';
import type { IOptionGroup } from '../system/components/option-selector/option-group-view';
import { formatLek } from '../system/text/format';
import { TEXT } from '../system/text/text';

/** What the item sheet shows for an item and the options chosen so far (REQ-MENU-4, -5). */
export interface IItemSheetView {
    readonly name: string;
    readonly description: string;
    /** `From 950 ALL` when options can add to it, else the price. */
    readonly basePrice: string;
    readonly groups: readonly IOptionGroup[];
    /** The price of one with the options chosen: `1,300 ALL`. */
    readonly price: string;
    /** Whether every required option is chosen, so the item could be added (REQ-MENU-6). */
    readonly isComplete: boolean;
    readonly isAvailable: boolean;
}

function groupOf(item: MenuItem, optionId: OptionId): OptionGroup | undefined {
    return item.optionGroups.find((group) =>
        group.options.some((option) => option.id === optionId),
    );
}

/**
 * The options chosen after one is tapped: a single-choice group's tap replaces its choice; a
 * multiple-choice group's tap adds or removes it, but adds nothing once the group has its most.
 */
export function toggleOption(
    item: MenuItem,
    chosen: readonly OptionId[],
    optionId: OptionId,
): readonly OptionId[] {
    const group = groupOf(item, optionId);
    if (group === undefined) {
        return chosen;
    }
    const groupIds = group.options.map((option) => option.id);
    const inGroup = new Set(groupIds);
    if (group.isSingleChoice()) {
        const others = chosen.filter((id) => !inGroup.has(id));
        return [...others, optionId];
    }
    if (chosen.includes(optionId)) {
        return chosen.filter((id) => id !== optionId);
    }
    const countInGroup = chosen.filter((id) => inGroup.has(id)).length;
    return countInGroup >= group.maxChoices ? chosen : [...chosen, optionId];
}

function selectorGroup(group: OptionGroup, chosen: readonly OptionId[]): IOptionGroup {
    return {
        id: group.id,
        title: group.name,
        choice: group.isSingleChoice() ? OptionChoice.One : OptionChoice.UpTo,
        maxChoices: group.maxChoices,
        isRequired: group.isRequired(),
        options: group.options
            .map((option) => ({
                id: option.id,
                label: option.name,
                extraPriceLek: option.extraPrice,
                isSelected: chosen.includes(option.id),
            }))
            .toArray(),
    };
}

/** The price of one item with the options chosen, in whole lek. */
export function choicePrice(item: MenuItem, chosen: readonly OptionId[]): Money {
    const options = chosen.map((id) => item.option(id));
    const extras = options
        .filter((option) => option !== undefined)
        .map((option) => option.extraPrice);
    return sumMoney([item.price, ...extras]);
}

const canAddTo = (item: MenuItem): boolean =>
    item.optionGroups.some((group) => group.options.some((option) => option.extraPrice > 0));

/** The item sheet's view of an item and the options chosen. */
export function itemSheetView(item: MenuItem, chosen: readonly OptionId[]): IItemSheetView {
    const base = formatLek(item.price);
    const price = choicePrice(item, chosen);
    const choice = ItemChoice.choose(item, chosen);
    return {
        name: item.name,
        description: item.description,
        basePrice: canAddTo(item) ? TEXT.restaurants.item.from(base) : base,
        groups: item.optionGroups.map((group) => selectorGroup(group, chosen)).toArray(),
        price: formatLek(price),
        isComplete: choice.isOk,
        isAvailable: item.isAvailable,
    };
}
