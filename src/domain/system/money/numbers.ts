import { isWhole } from '../math/math';
import { refuse } from '../validation/refuse';

/**
 * An amount of money in Albanian Lek (ALL), the only currency, as a whole number of lek: the cash
 * a customer pays (docs/design/modules/system.md). A branded number, so a plain number cannot
 * pass for money, nor money for a plain number, without a conversion.
 */
export type Money = number & { readonly brand: 'Money' };

/** An amount of money, which must be a whole number of lek from 0. */
export function toMoney(lek: number): Money {
    if (!isWhole(lek, 0)) {
        return refuse('An amount of money', lek, 'a whole number of lek from 0');
    }
    return lek as Money;
}
