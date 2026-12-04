import { List, OrderedMap } from 'immutable';

import type { CustomerId } from '../account/customer-id';
import type { FieldsOf } from '../system/classes/fields-of';
import type { IdempotencyKey } from '../system/ids/idempotency-key';
import type { OrderId } from '../system/ids/order-id';
import { NO_MONEY, sumMoney } from '../system/money/money';
import type { Money } from '../system/money/numbers';
import type { Result } from '../system/results/result';
import { fail, succeed } from '../system/results/result';
import type { Instant } from '../system/time/instant';
import { required } from '../system/validation/required';
import { lessMoney, smallerMoney } from './amounts';
import { CreditFailure } from './credit-failure';
import type { CreditGrant } from './credit-grant';
import { bySpendingOrder } from './credit-grant';
import type { CreditGrantId } from './credit-grant-id';
import type { ICreditPortion } from './credit-portion';
import { CreditSpend } from './credit-spend';
import type { CreditSpendId } from './credit-spend-id';

/** A spend of credits on an order, as the ledger is asked for it. */
export interface ISpendCredits {
    /** The new spend's ID. */
    readonly id: CreditSpendId;
    /** The call's key: a spend already made under it is given again, and nothing more spent. */
    readonly idempotencyKey: IdempotencyKey;
    /** The order the credits pay for. */
    readonly orderId: OrderId;
    /** How much the customer chose to spend. */
    readonly amount: Money;
    /** The order's whole total, which the credits may pay all of, but no more (FND-67). */
    readonly orderTotal: Money;
    /** When it is spent. */
    readonly at: Instant;
}

/** A return of a spend, as the ledger is asked for it. */
export interface IReturnCredits {
    /** The spend that comes back. */
    readonly spendId: CreditSpendId;
    /** The call's key: a return already made under it is given again, and nothing more done. */
    readonly idempotencyKey: IdempotencyKey;
    /** When it comes back. */
    readonly at: Instant;
}

/** A return of part of a spend, as the ledger is asked for it. */
export interface IReturnPartOfCredits extends IReturnCredits {
    /** How much comes back, above 0 and no more than is still spent. */
    readonly amount: Money;
}

/** A ledger after a change, with the spend the change made or found. */
export interface ICreditLedgerChange {
    /** The ledger after the change; the same ledger when nothing changed. */
    readonly ledger: CreditLedger;
    /** The spend made, returned, or found under the call's key. */
    readonly spend: CreditSpend;
}

/** Why the ledger refused a spend. */
export type SpendFailure =
    | typeof CreditFailure.NoAmount
    | typeof CreditFailure.OverOrderTotal
    | typeof CreditFailure.NotEnough;

/** Why the ledger refused a return. */
export type ReturnFailure =
    typeof CreditFailure.SpendNotFound | typeof CreditFailure.AlreadyReturned;

/** Why the ledger refused to return part of a spend. */
export type ReturnPartFailure =
    ReturnFailure | typeof CreditFailure.NoAmount | typeof CreditFailure.MoreThanSpent;

/** What is still to take, and what has been taken from each grant so far. */
interface IAllocation {
    readonly left: Money;
    readonly portions: List<ICreditPortion>;
}

/** A grant a spend's portion names, which the ledger must hold. */
const grantOf = (grant: CreditGrant | undefined): CreditGrant => required(grant, 'a spent grant');

/** Takes an amount from grants in turn, as much from each as it has, until none is left. */
function allocate(grants: List<CreditGrant>, amount: Money, at: Instant): List<ICreditPortion> {
    const start: IAllocation = { left: amount, portions: List() };
    const allocation = grants.reduce<IAllocation>((sofar, grant) => {
        const available = grant.availableAt(at);
        const taken = smallerMoney(sofar.left, available);
        if (taken === 0) {
            return sofar;
        }
        const portion: ICreditPortion = { grantId: grant.id, amount: taken };
        const left = lessMoney(sofar.left, taken);
        const portions = sofar.portions.push(portion);
        return { left, portions };
    }, start);
    return allocation.portions;
}

/**
 * One customer's credits: every grant they earned, with what is left of each, and every spend
 * on their orders (FND-66 to FND-69). Not event sourcing: each grant holds what is left of it.
 */
export class CreditLedger {
    /** A ledger from its fields. */
    static create(fields: FieldsOf<CreditLedger>): CreditLedger {
        return new CreditLedger(fields.customerId, fields.grants, fields.spends);
    }

    /** The ledger of a customer with no credits yet. */
    static empty(customerId: CustomerId): CreditLedger {
        const grants = OrderedMap<CreditGrantId, CreditGrant>();
        const spends = OrderedMap<CreditSpendId, CreditSpend>();
        return new CreditLedger(customerId, grants, spends);
    }

    declare private readonly brand: never;

    private constructor(
        /** The customer whose credits they are. */
        readonly customerId: CustomerId,
        /** Every grant, in the order they were added. */
        readonly grants: OrderedMap<CreditGrantId, CreditGrant>,
        /** Every spend, in the order they were made. */
        readonly spends: OrderedMap<CreditSpendId, CreditSpend>,
    ) {
        Object.freeze(this);
    }

    /** The balance at a moment: what is left of every grant not yet expired (FND-68). */
    balanceAt(moment: Instant): Money {
        const available = this.grants.valueSeq().map((grant) => grant.availableAt(moment));
        return sumMoney(available);
    }

    /**
     * The grants with credits to spend at a moment, in the order they are spent: the closest to
     * expiry first (FND-68). The wallet shows them, with their expiry dates.
     */
    availableAt(moment: Instant): List<CreditGrant> {
        const grants = this.grants.toList();
        return grants.filter((grant) => grant.availableAt(moment) > 0).sort(bySpendingOrder);
    }

    /** The credits expiring soon at a moment: within 30 days of their expiry (FND-100). */
    expiringSoonAt(moment: Instant): Money {
        const soon = this.grants
            .valueSeq()
            .filter((grant) => grant.isExpiringSoonAt(moment))
            .map((grant) => grant.availableAt(moment));
        return sumMoney(soon);
    }

    /** The grant made under a key, or undefined for none. */
    grantWithKey(key: IdempotencyKey): CreditGrant | undefined {
        return this.grants.find((grant) => grant.idempotencyKey === key);
    }

    /** The spend made under a key, or undefined for none. */
    spendWithKey(key: IdempotencyKey): CreditSpend | undefined {
        return this.spends.find((spend) => spend.idempotencyKey === key);
    }

    /** The ledger with a new grant. A grant with the same ID is a bug, and throws. */
    withGrant(grant: CreditGrant): CreditLedger {
        if (this.grants.has(grant.id)) {
            throw new RangeError(`Grant ${grant.id} is in the ledger already.`);
        }
        const grants = this.grants.set(grant.id, grant);
        return new CreditLedger(this.customerId, grants, this.spends);
    }

    /** The ledger with a grant expiring at a moment, or undefined when it has no such grant. */
    expiringGrant(grantId: CreditGrantId, at: Instant): CreditLedger | undefined {
        const grant = this.grants.get(grantId);
        if (grant === undefined) {
            return undefined;
        }
        const expired = grant.expiringAt(at);
        const grants = this.grants.set(grantId, expired);
        return new CreditLedger(this.customerId, grants, this.spends);
    }

    /**
     * Spends credits on an order, taking them from the grants closest to expiry first (FND-68).
     * The amount must be above 0, and no more than the order's total or the balance (FND-67). A
     * spend already made under the call's key is given again, and nothing more is spent (O-3).
     */
    spend(request: ISpendCredits): Result<ICreditLedgerChange, SpendFailure> {
        const existing = this.spendWithKey(request.idempotencyKey);
        if (existing !== undefined) {
            return succeed({ ledger: this, spend: existing });
        }
        const refusal = this.checkSpend(request);
        if (refusal !== undefined) {
            return fail(refusal);
        }
        const available = this.availableAt(request.at);
        const portions = allocate(available, request.amount, request.at);
        const spend = CreditSpend.create({
            id: request.id,
            idempotencyKey: request.idempotencyKey,
            orderId: request.orderId,
            amount: request.amount,
            spentAt: request.at,
            portions,
            returnedAt: null,
            returnKey: null,
            partReturns: List(),
        });
        const grants = portions.reduce(
            (changed, portion) =>
                changed.update(portion.grantId, (grant) => grantOf(grant).taking(portion.amount)),
            this.grants,
        );
        const spends = this.spends.set(spend.id, spend);
        const ledger = new CreditLedger(this.customerId, grants, spends);
        return succeed({ ledger, spend });
    }

    /**
     * Returns a whole spend, as when its order is declined or cancelled: each portion goes back
     * to its grant with the grant's original expiry, as if never spent; a grant whose expiry has
     * passed meanwhile stays expired (FND-69). A return already made under the call's key is
     * given again; a spend returned under another key is refused.
     */
    returnSpend(request: IReturnCredits): Result<ICreditLedgerChange, ReturnFailure> {
        const spend = this.spends.get(request.spendId);
        if (spend === undefined) {
            return fail(CreditFailure.SpendNotFound);
        }
        if (spend.returnKey === request.idempotencyKey) {
            return succeed({ ledger: this, spend });
        }
        if (spend.isReturned()) {
            return fail(CreditFailure.AlreadyReturned);
        }
        const returned = spend.returned(request.at, request.idempotencyKey);
        const grants = spend
            .portionsLeft()
            .reduce(
                (changed, portion) =>
                    changed.update(portion.grantId, (grant) =>
                        grantOf(grant).restoring(portion.amount),
                    ),
                this.grants,
            );
        const spends = this.spends.set(spend.id, returned);
        const ledger = new CreditLedger(this.customerId, grants, spends);
        return succeed({ ledger, spend: returned });
    }

    /**
     * Returns part of a spend, as when its order's total goes down after it was placed: a
     * declined or cancelled part, a sold-out item, or 18+ items not handed over (FND-100, U147,
     * U148). The credits go back to the grants they were taken from, the last taken first, with
     * their original expiry; a grant expired meanwhile stays expired. A return already made under
     * the call's key is given again, and nothing more done.
     */
    returnPart(request: IReturnPartOfCredits): Result<ICreditLedgerChange, ReturnPartFailure> {
        const spend = this.spends.get(request.spendId);
        if (spend === undefined) {
            return fail(CreditFailure.SpendNotFound);
        }
        if (spend.partReturnWithKey(request.idempotencyKey) !== undefined) {
            return succeed({ ledger: this, spend });
        }
        const refusal = this.checkPartReturn(spend, request.amount);
        if (refusal !== undefined) {
            return fail(refusal);
        }
        const { amount, at, idempotencyKey } = request;
        const changed = spend.withPartReturned(amount, at, idempotencyKey);
        const last = changed.partReturns.last();
        const part = required(last, 'the part returned');
        const grants = part.portions.reduce(
            (sofar, portion) =>
                sofar.update(portion.grantId, (grant) => grantOf(grant).restoring(portion.amount)),
            this.grants,
        );
        const spends = this.spends.set(spend.id, changed);
        const ledger = new CreditLedger(this.customerId, grants, spends);
        return succeed({ ledger, spend: changed });
    }

    private checkPartReturn(spend: CreditSpend, amount: Money): ReturnPartFailure | undefined {
        if (spend.isReturned()) {
            return CreditFailure.AlreadyReturned;
        }
        if (amount === NO_MONEY) {
            return CreditFailure.NoAmount;
        }
        return amount > spend.leftSpent() ? CreditFailure.MoreThanSpent : undefined;
    }

    private checkSpend(request: ISpendCredits): SpendFailure | undefined {
        if (request.amount === NO_MONEY) {
            return CreditFailure.NoAmount;
        }
        if (request.amount > request.orderTotal) {
            return CreditFailure.OverOrderTotal;
        }
        if (request.amount > this.balanceAt(request.at)) {
            return CreditFailure.NotEnough;
        }
        return undefined;
    }
}
