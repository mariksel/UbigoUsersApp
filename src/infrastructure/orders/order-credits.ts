import type { IReturnCreditsRequest } from '../../application-core/credits/return-credits-request';
import type { ISpendCreditsRequest } from '../../application-core/credits/spend-credits-request';
import type { CustomerId } from '../../domain/account/customer-id';
import type { CreditFailure } from '../../domain/credits/credit-failure';
import type { CreditSpendId } from '../../domain/credits/credit-spend-id';
import type { Money } from '../../domain/system/money/numbers';
import type { Result } from '../../domain/system/results/result';
import type { Instant } from '../../domain/system/time/instant';

/** A return of part of a spend. */
export interface IReturnPartRequest extends IReturnCreditsRequest {
    /** How much comes back, above 0 and no more than is still spent. */
    readonly amount: Money;
}

/** Why a customer's credits could not be spent on an order or a tip; nothing is spent. */
export type OrderSpendFailure =
    | typeof CreditFailure.NoAmount
    | typeof CreditFailure.OverOrderTotal
    | typeof CreditFailure.NotEnough;

/**
 * The credit ledger as the Orders fake uses it on the backend's side (FND-67 to FND-69): a
 * customer's balance at a moment, spending credits on an order or a tip, and returning a whole
 * spend when its order is declined or cancelled, or part of it when its total goes down. It
 * names the customer, as the backend does, rather than reading the device's session, and never
 * uses up Demo's "fail the next call". The
 * composition root binds it to the Credits fake.
 */
export abstract class OrderCredits {
    /** A customer's balance of unexpired credits at a moment. */
    abstract balanceAt(customerId: CustomerId, at: Instant): Promise<Money>;

    /** Spends a customer's credits, closest to expiry first; the same key gives the same spend. */
    abstract spend(
        customerId: CustomerId,
        request: ISpendCreditsRequest,
    ): Promise<Result<CreditSpendId, OrderSpendFailure>>;

    /**
     * Returns a customer's whole spend, with its original expiry dates; the same key returns
     * nothing more, and a spend already returned stays returned.
     */
    abstract returnSpend(customerId: CustomerId, request: IReturnCreditsRequest): Promise<void>;

    /**
     * Returns part of a customer's spend, with its original expiry dates, as when the order's
     * total goes down after it was placed (FND-100, U148); the same key returns nothing more.
     */
    abstract returnPart(customerId: CustomerId, request: IReturnPartRequest): Promise<void>;
}
