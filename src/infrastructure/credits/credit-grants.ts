import type { CustomerId } from '../../domain/account/customer-id';
import type { CreditFailure } from '../../domain/credits/credit-failure';
import type { CreditGrant } from '../../domain/credits/credit-grant';
import type { CreditSource } from '../../domain/credits/credit-source';
import type { IdempotencyKey } from '../../domain/system/ids/idempotency-key';
import type { OrderId } from '../../domain/system/ids/order-id';
import type { Money } from '../../domain/system/money/numbers';
import type { Result } from '../../domain/system/results/result';

/** Credits granted to a customer on the backend's side (FND-66, FND-82, FND-93). */
export interface IGrantCreditsRequest {
    /** The call's key: granting again under it grants nothing more, and gives the same grant. */
    readonly idempotencyKey: IdempotencyKey;
    /** The customer the credits are for. */
    readonly customerId: CustomerId;
    /** Where they come from. */
    readonly source: CreditSource;
    /** How many, above 0. */
    readonly amount: Money;
}

/** Why credits could not be granted. */
export type GrantCreditsFailure = typeof CreditFailure.NoAmount;

/** Part of the credits spent on an order, to come back on the backend's side (U202). */
export interface IReturnOrderCreditsRequest {
    /** The call's key: returning again under it returns nothing more. */
    readonly idempotencyKey: IdempotencyKey;
    /** The customer who spent them. */
    readonly customerId: CustomerId;
    /** The order they were spent on. */
    readonly orderId: OrderId;
    /** How much at most, above 0. */
    readonly amount: Money;
}

/**
 * How Problem Reports gives back the credits spent on an order when a card refund is more than
 * the card paid (FND-100, U202): the latest-expiring first, each keeping its own expiry, up to
 * what is still spent. It answers how much came back; what is left is the caller's to grant.
 */
export interface IOrderCreditReturns {
    /** Returns up to an amount of an order's spent credits, once for each key. */
    returnOrderCredits(request: IReturnOrderCreditsRequest): Promise<Money>;
}

/**
 * How the other fakes grant credits, as the backend does on its own side: Promotions for
 * cashback and rewards, Problem Reports for refunds and goodwill, and Gift Cards for a redeemed
 * card (FND-66, FND-82, FND-93). No real adapter has it, so it is a seam of the fakes, which
 * `FakeCreditsApi` serves; each of those modules may use Credits. A grant is earned when it is
 * made, and expires 12 months later (FND-68).
 */
export interface ICreditGrants {
    /** Grants credits to a customer, once for each idempotency key. */
    grant(request: IGrantCreditsRequest): Promise<Result<CreditGrant, GrantCreditsFailure>>;
}
