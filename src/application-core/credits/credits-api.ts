import type { CreditFailure } from '../../domain/credits/credit-failure';
import type { CreditSpend } from '../../domain/credits/credit-spend';
import type { NetworkFailure } from '../../domain/system/results/network-failure';
import type { Result } from '../../domain/system/results/result';
import type { AccountFailure } from '../account/account-failure';
import type { ICreditWallet } from './credit-wallet';
import type { IReturnCreditsRequest } from './return-credits-request';
import type { ISpendCreditsRequest } from './spend-credits-request';

/** Why the signed-in customer's credits could not be read. */
export type ReadCreditsFailure = typeof AccountFailure.SessionEnded | NetworkFailure;

/** Why credits could not be spent. */
export type SpendCreditsFailure =
    | ReadCreditsFailure
    | typeof CreditFailure.NoAmount
    | typeof CreditFailure.OverOrderTotal
    | typeof CreditFailure.NotEnough;

/** Why a spend could not come back. */
export type ReturnCreditsFailure =
    ReadCreditsFailure | typeof CreditFailure.SpendNotFound | typeof CreditFailure.AlreadyReturned;

/**
 * The backend's credit ledger (docs/design/modules/credits.md): the signed-in customer's balance
 * and grants, spending credits on an order, and returning a spend when its order does not go
 * ahead. Grants are made on the backend's side, by promotions, support and gift cards. The fake
 * is `FakeCreditsApi`; the HTTP adapter comes in I04.
 */
export abstract class CreditsApi {
    /**
     * The signed-in customer's balance, the part of it expiring soon, and their grants with
     * credits left, soonest expiry first (FND-68, FND-100).
     */
    abstract wallet(): Promise<Result<ICreditWallet, ReadCreditsFailure>>;

    /**
     * Spends the signed-in customer's credits on an order, the grants closest to expiry first
     * (FND-67, FND-68). Refused for no amount, more than the order's total, or more than the
     * balance. Sending the same idempotency key again gives the same spend.
     */
    abstract spend(
        request: ISpendCreditsRequest,
    ): Promise<Result<CreditSpend, SpendCreditsFailure>>;

    /**
     * Returns a whole spend of the signed-in customer, as when its order is declined or
     * cancelled: the credits come back with their original expiry dates, and a grant expired
     * meanwhile stays expired (FND-69). Sending the same idempotency key again gives the same
     * spend; a spend already returned under another key is refused.
     */
    abstract returnSpend(
        request: IReturnCreditsRequest,
    ): Promise<Result<CreditSpend, ReturnCreditsFailure>>;
}
