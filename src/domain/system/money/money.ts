import type { Count } from '../math/math';
import type { Money } from './numbers';
import { toMoney } from './numbers';

/** The code shown after every amount: prices are shown as whole lek with "ALL". */
export const CURRENCY_CODE = 'ALL';

/** No money, as a sum of nothing is. */
export const NO_MONEY = toMoney(0);

/** Digits in groups of three, counted from the right, for the thousands separator. */
const THOUSANDS = /\B(?=(\d{3})+(?!\d))/g;

/** Two amounts together. */
export const addMoney = (first: Money, second: Money): Money => toMoney(first + second);

/** All the amounts together, or no money for none. */
export const sumMoney = (amounts: Iterable<Money>): Money =>
    Array.from(amounts).reduce(addMoney, NO_MONEY);

/** An amount some number of times over, such as an item's price for its quantity. */
export const multiplyMoney = (amount: Money, times: Count): Money => toMoney(amount * times);

/** An amount as the app shows it: whole lek, thousands separated by commas, then "ALL". */
export function formatMoney(amount: Money): string {
    const digits = String(amount);
    const grouped = digits.replace(THOUSANDS, ',');
    return `${grouped} ${CURRENCY_CODE}`;
}
