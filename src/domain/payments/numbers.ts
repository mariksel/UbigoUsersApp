import { isWhole } from '../system/math/math';
import { refuse } from '../system/validation/refuse';

/** Payments' branded values, each made only by a creator that checks it. */

/** The first month of a card's expiry. */
const FIRST_MONTH = 1;
/** The last month of a card's expiry. */
const LAST_MONTH = 12;
/** The earliest year a card's expiry is read as: a card shows two digits, read as 20xx. */
const FIRST_YEAR = 2000;
/** The latest year a card's expiry is read as. */
const LAST_YEAR = 2099;
/** The last four digits of a card number. */
const LAST_FOUR = /^\d{4}$/;

/** The month a card expires at the end of, from 1 for January to 12. */
export type ExpiryMonth = number & { readonly brand: 'ExpiryMonth' };
/** The year a card expires in, in four digits, from 2000 to 2099. */
export type ExpiryYear = number & { readonly brand: 'ExpiryYear' };
/** The last four digits of a card number: all of the number the app ever keeps (FND-94). */
export type CardLastFour = string & { readonly brand: 'CardLastFour' };

/** Whether a number can be an expiry month: a whole number from 1 to 12. */
export const isExpiryMonth = (value: number): boolean =>
    isWhole(value, FIRST_MONTH) && value <= LAST_MONTH;

/** Whether a number can be an expiry year: a whole number from 2000 to 2099. */
export const isExpiryYear = (value: number): boolean =>
    isWhole(value, FIRST_YEAR) && value <= LAST_YEAR;

/** Whether text can be a card's last four digits: exactly four digits. */
export const isCardLastFour = (value: string): boolean => LAST_FOUR.test(value);

/** An expiry month, which must be a whole number from 1 to 12. */
export function toExpiryMonth(value: number): ExpiryMonth {
    if (!isExpiryMonth(value)) {
        return refuse("A card's expiry month", value, 'a whole number from 1 to 12');
    }
    return value as ExpiryMonth;
}

/** An expiry year, which must be a whole number from 2000 to 2099. */
export function toExpiryYear(value: number): ExpiryYear {
    if (!isExpiryYear(value)) {
        return refuse("A card's expiry year", value, 'a whole number from 2000 to 2099');
    }
    return value as ExpiryYear;
}

/** A card's last four digits, which must be exactly four digits. A malformed one is a bug. */
export function toCardLastFour(value: string): CardLastFour {
    if (!isCardLastFour(value)) {
        throw new RangeError(`A card's last four digits must be four digits, not "${value}".`);
    }
    return value as CardLastFour;
}
