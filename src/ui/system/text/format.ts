import { TEXT } from './text';

const WHOLE_NUMBERS = new Intl.NumberFormat('en', { maximumFractionDigits: 0 });
const SCORES = new Intl.NumberFormat('en', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/**
 * A price in whole lek as the app writes it: `1,200 ALL`, with a comma between thousands and no
 * decimals (design system, "Prices, numbers and times").
 */
export function formatLek(amount: number): string {
    const digits = WHOLE_NUMBERS.format(amount);
    return TEXT.money.lek(digits);
}

/** A rating score with one decimal: `4.7`. */
export const formatScore = (score: number): string => SCORES.format(score);
