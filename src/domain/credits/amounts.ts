import type { Money } from '../system/money/numbers';
import { toMoney } from '../system/money/numbers';

/** Credits' arithmetic on amounts, each result checked as money. */

/** An amount less another, which must not be more than it. */
export const lessMoney = (amount: Money, less: Money): Money => toMoney(amount - less);

/** The smaller of two amounts. */
export const smallerMoney = (first: Money, second: Money): Money =>
    second < first ? second : first;

/** How much of one amount is beyond another, or none when it is not more. */
export const excessOf = (amount: Money, beyond: Money): Money =>
    amount > beyond ? lessMoney(amount, beyond) : toMoney(0);
