import type { Money } from '../../system/money/numbers';
import type { TipPercent } from './tip-percent';

/** How the customer chooses a tip at checkout (FND-80). */
export const TipKind = {
    /** No tip. */
    None: 'none',
    /** One of the quick choices, a percentage of the food total after promotions. */
    Percent: 'percent',
    /** An amount the customer types. */
    Custom: 'custom',
} as const;

/** One of the values of {@link TipKind}. */
export type TipKind = (typeof TipKind)[keyof typeof TipKind];

/** No tip. */
export interface INoTip {
    /** Always none. */
    readonly kind: typeof TipKind.None;
}

/** A quick choice: a percentage of the food total after promotions, rounded up to 10 ALL. */
export interface IPercentTip {
    /** Always percent. */
    readonly kind: typeof TipKind.Percent;
    /** Which quick choice. */
    readonly percent: TipPercent;
}

/** An amount the customer types. */
export interface ICustomTip {
    /** Always custom. */
    readonly kind: typeof TipKind.Custom;
    /** The tip, in whole lek. */
    readonly amount: Money;
}

/** The tip the customer chooses at checkout: none, a quick choice, or a custom amount. */
export type TipChoice = INoTip | IPercentTip | ICustomTip;

/** What one quick choice comes to for an order, as the quote offers it. */
export interface ITipOption {
    /** The quick choice. */
    readonly percent: TipPercent;
    /** Its amount for this order. */
    readonly amount: Money;
}
