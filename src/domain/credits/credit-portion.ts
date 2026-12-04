import type { Money } from '../system/money/numbers';
import type { CreditGrantId } from './credit-grant-id';

/** The part of a spend taken from one grant, so it can come back to that grant (FND-69). */
export interface ICreditPortion {
    /** The grant it was taken from. */
    readonly grantId: CreditGrantId;
    /** How much was taken from it, above 0. */
    readonly amount: Money;
}
