import { refuse } from '../validation/refuse';

/**
 * Numbers every module counts and draws with, each a branded number made only by a creator that
 * checks it.
 */

/** A whole number of things, such as items in a cart or digits in a code. */
export type Count = number & { readonly brand: 'Count' };
/** A number from 0 up to, but not including, 1, as a random source draws. */
export type Fraction = number & { readonly brand: 'Fraction' };

/** Whether a number is whole, and no less than a lowest value. */
export const isWhole = (value: number, from: number): boolean =>
    Number.isSafeInteger(value) && value >= from;

/** A count, which must be a whole number from 0. */
export function toCount(value: number): Count {
    if (!isWhole(value, 0)) {
        return refuse('A count', value, 'a whole number from 0');
    }
    return value as Count;
}

/** A fraction, which must be a number from 0 up to, but not including, 1. */
export function toFraction(value: number): Fraction {
    if (!(value >= 0 && value < 1)) {
        return refuse('A fraction', value, 'a number from 0 up to 1');
    }
    return value as Fraction;
}
