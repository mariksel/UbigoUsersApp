import { formatLek } from '../../text/format';
import { TEXT } from '../../text/text';
import { BadgeTone } from '../badge/badge';

/** How many options of a group can be chosen: exactly one, or up to a number. */
export const OptionChoice = { One: 'one', UpTo: 'up-to' } as const;

/** One of the ways to choose options. */
export type OptionChoice = (typeof OptionChoice)[keyof typeof OptionChoice];

/** One option of a group, as plain data from the menu and the choice so far. */
export interface IOption {
    readonly id: string;
    readonly label: string;
    /** What it adds to the price, in whole lek; 0 adds nothing. */
    readonly extraPriceLek: number;
    readonly isSelected: boolean;
}

/** A group of an item's options, such as Size or Extras. */
export interface IOptionGroup {
    readonly id: string;
    readonly title: string;
    readonly choice: OptionChoice;
    /** For a choice of up to a number: how many. */
    readonly maxChoices: number;
    readonly isRequired: boolean;
    readonly options: readonly IOption[];
}

/** An option as shown. */
export interface IOptionView extends IOption {
    readonly extraPrice: string;
    /** Whether it cannot be chosen, because the group has as many as it allows. */
    readonly isDisabled: boolean;
}

/** A group as shown: its hint, its badge, and its options. */
export interface IOptionGroupView {
    readonly isSingle: boolean;
    readonly hint: string;
    readonly badge: string;
    readonly badgeTone: BadgeTone;
    readonly options: readonly IOptionView[];
}

/**
 * How a group reads: "Choose 1" or "Choose up to 3", a "Required" or "Optional" badge, the extra
 * prices, and the options that can no longer be chosen once a group has its most.
 */
export function optionGroupView(group: IOptionGroup): IOptionGroupView {
    const isSingle = group.choice === OptionChoice.One;
    const selected = group.options.filter((option) => option.isSelected).length;
    const isFull = !isSingle && selected >= group.maxChoices;
    return {
        isSingle,
        hint: isSingle ? TEXT.options.chooseOne : TEXT.options.chooseUpTo(group.maxChoices),
        badge: group.isRequired ? TEXT.common.required : TEXT.common.optional,
        badgeTone: group.isRequired ? BadgeTone.Warning : BadgeTone.Neutral,
        options: group.options.map((option) => optionView(option, isFull)),
    };
}

function optionView(option: IOption, isFull: boolean): IOptionView {
    const price = formatLek(option.extraPriceLek);
    return {
        ...option,
        extraPrice: option.extraPriceLek > 0 ? TEXT.options.extraPrice(price) : '',
        isDisabled: isFull && !option.isSelected,
    };
}
