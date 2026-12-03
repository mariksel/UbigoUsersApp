import { isWhole } from '../system/math/math';
import { refuse } from '../system/validation/refuse';

/** Orders' branded numbers, each made only by a creator that checks it. */

/**
 * An order's number, which the customer and support read, such as 1042: counted up from 1 as
 * orders are placed.
 */
export type OrderNumber = number & { readonly brand: 'OrderNumber' };

/** An order's number, which must be a whole number from 1. */
export function toOrderNumber(value: number): OrderNumber {
    if (!isWhole(value, 1)) {
        return refuse("An order's number", value, 'a whole number from 1');
    }
    return value as OrderNumber;
}
