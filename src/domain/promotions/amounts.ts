import type { Money } from '../system/money/numbers';
import { toMoney } from '../system/money/numbers';

/** Promotions' arithmetic on amounts, each result checked as money. */

/** The smaller of two amounts. */
export const smallerOf = (first: Money, second: Money): Money => (second < first ? second : first);

/** An amount less another, or nothing when the other is more: a price never goes below 0. */
export function lessMoneyOrNone(amount: Money, less: Money): Money {
    const left = Math.max(0, amount - less);
    return toMoney(left);
}

/** A hundred percent. */
const WHOLE_PERCENT = 100;

/** Percentage promotions and cashback round to a multiple of this many lek (FND-100, U187). */
const ROUNDING_STEP_LEK = 10;

/**
 * A percentage of an amount, rounded to the nearest 10 ALL, a half rounding up: 45 becomes 50
 * and 44 becomes 40 (FND-100, U187). Worked out in whole numbers, so no fraction is lost.
 */
export function percentToNearestTen(amount: Money, percent: number): Money {
    const hundredths = amount * percent;
    const step = WHOLE_PERCENT * ROUNDING_STEP_LEK;
    const steps = Math.floor((hundredths + step / 2) / step);
    return toMoney(steps * ROUNDING_STEP_LEK);
}
