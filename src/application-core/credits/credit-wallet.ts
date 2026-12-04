import type { List } from 'immutable';

import type { CreditGrant } from '../../domain/credits/credit-grant';
import type { Money } from '../../domain/system/money/numbers';

/** The signed-in customer's credits, as the wallet shows them (FND-68, FND-72). */
export interface ICreditWallet {
    /** The balance now: what is left of every grant not yet expired. */
    readonly balance: Money;
    /** How much of the balance is expiring soon: within 30 days (FND-100). */
    readonly expiringSoon: Money;
    /**
     * The grants with credits left, each with its source and expiry, in the order they are
     * spent: the closest to expiry first, so those that expire soon come first; each says
     * whether it is expiring soon.
     */
    readonly grants: List<CreditGrant>;
}
