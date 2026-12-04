import { List } from 'immutable';

import type { FieldsOf } from '../system/classes/fields-of';
import type { IdempotencyKey } from '../system/ids/idempotency-key';
import type { OrderId } from '../system/ids/order-id';
import { sumMoney } from '../system/money/money';
import type { Money } from '../system/money/numbers';
import type { Instant } from '../system/time/instant';
import { lessMoney } from './amounts';
import type { ICreditPortion } from './credit-portion';
import type { CreditSpendId } from './credit-spend-id';

/**
 * Part of a spend come back, because its order's total went down after it was placed (FND-100,
 * U147, U148): how much, under which key and when, and what went back to each grant.
 */
export interface ICreditReturn {
    /** The key of the call that returned it, so a retry returns nothing more (O-3). */
    readonly idempotencyKey: IdempotencyKey;
    /** How much came back, above 0. */
    readonly amount: Money;
    /** When it came back. */
    readonly at: Instant;
    /** What went back to each grant. */
    readonly portions: List<ICreditPortion>;
}

/** The amounts of some portions, together. */
function totalOf(portions: List<ICreditPortion>): Money {
    const amounts = portions.map((portion) => portion.amount);
    return sumMoney(amounts);
}

/** Whether a part return holds together: above 0, its portions making it. */
const isPartReturnValid = (part: ICreditReturn): boolean =>
    part.amount > 0 && totalOf(part.portions) === part.amount;

/** Whether a spend's part returns hold together, and come to no more than it. */
function arePartReturnsValid(returns: List<ICreditReturn>, amount: Money): boolean {
    const amounts = returns.map((part) => part.amount);
    const returned = sumMoney(amounts);
    return returns.every(isPartReturnValid) && returned <= amount;
}

/**
 * Which credits come back when part of a spend does (FND-100, U202): the latest-expiring first,
 * each keeping its own expiry. A spend takes the soonest-expiring credits first, so this is the
 * reverse of the order they were taken in. Kept apart, so the rule can change in one place.
 */
export function partReturnPortions(
    portionsLeft: List<ICreditPortion>,
    amount: Money,
): List<ICreditPortion> {
    const latestFirst = portionsLeft.reverse();
    const start = { left: amount, portions: List<ICreditPortion>() };
    const taken = latestFirst.reduce((sofar, portion) => {
        const back = portion.amount < sofar.left ? portion.amount : sofar.left;
        if (back === 0) {
            return sofar;
        }
        const part: ICreditPortion = { grantId: portion.grantId, amount: back };
        return { left: lessMoney(sofar.left, back), portions: sofar.portions.push(part) };
    }, start);
    return taken.portions;
}

/**
 * Credits spent on an order, in the amount the customer chose, and the grants they were taken
 * from, closest to expiry first (FND-67, FND-68). When the order does not go ahead, the spend
 * comes back to those grants (FND-69).
 */
export class CreditSpend {
    /**
     * A spend from its fields. Its portions must add up to its amount, which must be above 0; a
     * spend that came back has both the moment and the key it came back under; and its part
     * returns, each above 0, come to no more than its amount.
     */
    static create(fields: FieldsOf<CreditSpend>): CreditSpend {
        const { id, amount, portions, returnedAt, returnKey, partReturns } = fields;
        const portionAmounts = portions.map((portion) => portion.amount);
        const taken = sumMoney(portionAmounts);
        const hasEmptyPortion = portions.some((portion) => portion.amount <= 0);
        if (amount <= 0 || taken !== amount || hasEmptyPortion) {
            throw new RangeError(`Spend ${id} needs portions above 0 that add up to its amount.`);
        }
        if ((returnedAt === null) !== (returnKey === null)) {
            throw new RangeError(`Spend ${id} needs both when and under which key it came back.`);
        }
        if (!arePartReturnsValid(partReturns, amount)) {
            throw new RangeError(`Spend ${id} cannot return more than was spent.`);
        }
        return new CreditSpend(
            id,
            fields.idempotencyKey,
            fields.orderId,
            amount,
            fields.spentAt,
            portions,
            returnedAt,
            returnKey,
            partReturns,
        );
    }

    declare private readonly brand: never;

    private constructor(
        /** Which spend it is. */
        readonly id: CreditSpendId,
        /** The key of the call that spent it, so a retry spends nothing more (O-3). */
        readonly idempotencyKey: IdempotencyKey,
        /** The order the credits paid for. */
        readonly orderId: OrderId,
        /** How much was spent. */
        readonly amount: Money,
        /** When it was spent. */
        readonly spentAt: Instant,
        /** What was taken from each grant, closest to expiry first. */
        readonly portions: List<ICreditPortion>,
        /** When it came back, because the order did not go ahead; null while it stays spent. */
        readonly returnedAt: Instant | null,
        /** The key of the call that returned it; null while it stays spent. */
        readonly returnKey: IdempotencyKey | null,
        /** The parts of it come back before, as its order's total went down, in turn. */
        readonly partReturns: List<ICreditReturn>,
    ) {
        Object.freeze(this);
    }

    /** Whether it has come back. */
    isReturned(): boolean {
        return this.returnedAt !== null;
    }

    /** How much of it is still spent: nothing once it has come back whole. */
    leftSpent(): Money {
        if (this.isReturned()) {
            return lessMoney(this.amount, this.amount);
        }
        const amounts = this.partReturns.map((part) => part.amount);
        const returned = sumMoney(amounts);
        return lessMoney(this.amount, returned);
    }

    /**
     * What is still taken from each grant, in the order taken: its portions less what its part
     * returns gave back; grants with nothing left taken are left out.
     */
    portionsLeft(): List<ICreditPortion> {
        const givenBack = this.partReturns.flatMap((part) => part.portions);
        return this.portions
            .map((portion) => {
                const back = givenBack.filter((each) => each.grantId === portion.grantId);
                const backTotal = totalOf(back);
                const amount = lessMoney(portion.amount, backTotal);
                return { grantId: portion.grantId, amount };
            })
            .filter((portion) => portion.amount > 0);
    }

    /** The part return made under a key, or undefined for none. */
    partReturnWithKey(key: IdempotencyKey): ICreditReturn | undefined {
        return this.partReturns.find((part) => part.idempotencyKey === key);
    }

    /** The spend come back whole, whatever is still spent of it, at a moment, under a key. */
    returned(at: Instant, key: IdempotencyKey): CreditSpend {
        return CreditSpend.create({ ...this.fields(), returnedAt: at, returnKey: key });
    }

    /**
     * The spend with part of it come back, from the grants `partReturnPortions` picks (U202).
     * The amount must be above 0 and no more than is still spent.
     */
    withPartReturned(amount: Money, at: Instant, key: IdempotencyKey): CreditSpend {
        const left = this.portionsLeft();
        const portions = partReturnPortions(left, amount);
        const part: ICreditReturn = {
            idempotencyKey: key,
            amount,
            at,
            portions,
        };
        const frozen = Object.freeze(part);
        const partReturns = this.partReturns.push(frozen);
        return CreditSpend.create({ ...this.fields(), partReturns });
    }

    private fields(): FieldsOf<CreditSpend> {
        return {
            id: this.id,
            idempotencyKey: this.idempotencyKey,
            orderId: this.orderId,
            amount: this.amount,
            spentAt: this.spentAt,
            portions: this.portions,
            returnedAt: this.returnedAt,
            returnKey: this.returnKey,
            partReturns: this.partReturns,
        };
    }
}
