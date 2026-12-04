import type { CreditSpendId } from '../../domain/credits/credit-spend-id';
import type { Fulfilment } from '../../domain/orders/pricing/fulfilment';
import type { OrderBill } from '../../domain/orders/pricing/order-bill';
import { PaymentMethod } from '../../domain/orders/pricing/payment-choice';
import type { PriceParts } from '../../domain/orders/pricing/price-parts';
import { excessOf, smallerMoney } from '../../domain/credits/amounts';
import type { CardId } from '../../domain/payments/card-id';
import type { PaymentId } from '../../domain/payments/payment-id';
import type { Count } from '../../domain/system/math/math';
import type { IdempotencyKey } from '../../domain/system/ids/idempotency-key';
import { NO_MONEY, sumMoney } from '../../domain/system/money/money';
import type { Money } from '../../domain/system/money/numbers';
import { toMoney } from '../../domain/system/money/numbers';
import type { Instant } from '../../domain/system/time/instant';

/** Money taken from, or given back to, one card payment or one credit spend. */
export interface IMoneyMove<TId> {
    /** The card payment or the credit spend. */
    readonly id: TId;
    /** How much, above 0. */
    readonly amount: Money;
}

/**
 * One change to what an order costs after it was placed (FND-100): a part declined or cancelled,
 * a sold-out item substituted or removed, 18+ items not handed over, or items added (U147, U148,
 * U158, U175, U176). It holds the order's price parts after it, and the money it moved: a card
 * charged for an addition, credits spent on one, card refunds and credits returned.
 */
export interface IBillChange {
    /** The change's key, so the same change is never made twice. */
    readonly key: IdempotencyKey;
    /** When it was made. */
    readonly at: Instant;
    /** The order's price parts after it, with the credits still used. */
    readonly priceParts: PriceParts;
    /** A card charge for an addition, or null. */
    readonly charge: IMoneyMove<PaymentId> | null;
    /** Credits spent on an addition, or null. */
    readonly spend: IMoneyMove<CreditSpendId> | null;
    /** What went back to each card payment. */
    readonly cardRefunds: readonly IMoneyMove<PaymentId>[];
    /** What came back of each credit spend. */
    readonly creditReturns: readonly IMoneyMove<CreditSpendId>[];
}

/** What an order was priced with when placed, so it can be priced again as it changes. */
export interface IBillPricing {
    /** Delivery or pickup. */
    readonly fulfilment: Fulfilment;
    /** The promo code typed at checkout, or null. */
    readonly promoCode: string | null;
    /** Whether the customer was a member when it was placed: a free base stays free (U185). */
    readonly isMember: boolean;
    /** How many orders the customer had placed before it. */
    readonly earlierOrderCount: Count;
    /** The saved card it is paid by, charged for what it costs more; null for cash. */
    readonly cardId: CardId | null;
}

/** The price parts an order has now: those of its last change, or those it was placed with. */
export const currentPartsOf = (bill: OrderBill, changes: readonly IBillChange[]): PriceParts =>
    changes.at(-1)?.priceParts ?? bill.priceParts;

/** What is left of each card payment of an order, in the order they were made. */
export function cardPaymentsLeft(
    bill: OrderBill,
    changes: readonly IBillChange[],
): readonly IMoneyMove<PaymentId>[] {
    const first: IMoneyMove<PaymentId>[] =
        bill.cardPaymentId === null
            ? []
            : [{ id: bill.cardPaymentId, amount: bill.cardCharged() }];
    const charges = changes.flatMap((change) => (change.charge === null ? [] : [change.charge]));
    const refunds = changes.flatMap((change) => change.cardRefunds);
    return [...first, ...charges].map((payment) => {
        const back = refunds.filter((refund) => refund.id === payment.id);
        const refunded = totalOf(back);
        const left = payment.amount - refunded;
        return { id: payment.id, amount: toMoney(left) };
    });
}

/** What is still spent of each credit spend of an order, in the order they were made. */
export function creditSpendsLeft(
    bill: OrderBill,
    changes: readonly IBillChange[],
): readonly IMoneyMove<CreditSpendId>[] {
    const used = bill.priceParts.creditsUsed;
    const first: IMoneyMove<CreditSpendId>[] =
        bill.creditSpendId === null ? [] : [{ id: bill.creditSpendId, amount: used }];
    const spends = changes.flatMap((change) => (change.spend === null ? [] : [change.spend]));
    const returns = changes.flatMap((change) => change.creditReturns);
    return [...first, ...spends].map((spend) => {
        const back = returns.filter((each) => each.id === spend.id);
        const returned = totalOf(back);
        const left = spend.amount - returned;
        return { id: spend.id, amount: toMoney(left) };
    });
}

/** The amounts of some money moves, together. */
export function totalOf<TId>(moves: readonly IMoneyMove<TId>[]): Money {
    const amounts = moves.map((move) => move.amount);
    return sumMoney(amounts);
}

/**
 * Takes an amount from some moves, the last first, as much from each as it has: which card
 * payment is refunded, or which spend's credits come back, when an order's total goes down.
 */
export function takeLastFirst<TId>(
    moves: readonly IMoneyMove<TId>[],
    amount: Money,
): readonly IMoneyMove<TId>[] {
    const none: readonly IMoneyMove<TId>[] = [];
    const start = { left: amount, taken: none };
    const result = moves.toReversed().reduce((sofar, move) => {
        const take = Math.min(sofar.left, move.amount);
        if (take === 0) {
            return sofar;
        }
        const taken = [...sofar.taken, { id: move.id, amount: toMoney(take) }];
        return { left: toMoney(sofar.left - take), taken };
    }, start);
    return result.taken;
}

/** How an order's money settles when its total changes, before any card or ledger is called. */
export interface IMoneySettlement {
    /** The credits still used after the change. */
    readonly creditsUsed: Money;
    /** What goes back to each card payment, the last first (U147, U148). */
    readonly cardRefunds: readonly IMoneyMove<PaymentId>[];
    /** What comes back of each credit spend, the last first, beyond what the card paid (U148). */
    readonly creditReturns: readonly IMoneyMove<CreditSpendId>[];
    /** What the card is to be charged more, as for a dearer substitute (U175); none for cash. */
    readonly toCharge: Money;
}

/**
 * How an order's money settles when its total becomes another (FND-69, FND-100, U147, U148):
 * the credits keep paying as much of the new total as they did, up to it; for a card order, the
 * card is refunded what it paid beyond the rest, the last payment first, or charged the
 * difference when the total went up; for cash, the cash due is what is left. So the card, or the
 * cash due, goes down first, and credits come back only beyond it.
 */
export function settleMoney(
    bill: OrderBill,
    changes: readonly IBillChange[],
    newTotal: Money,
): IMoneySettlement {
    const spends = creditSpendsLeft(bill, changes);
    const creditsPaid = totalOf(spends);
    const creditsUsed = smallerMoney(creditsPaid, newTotal);
    const creditsBack = toMoney(creditsPaid - creditsUsed);
    const creditReturns = takeLastFirst(spends, creditsBack);
    const rest = toMoney(newTotal - creditsUsed);
    if (bill.paymentMethod === PaymentMethod.Cash) {
        return { creditsUsed, cardRefunds: [], creditReturns, toCharge: NO_MONEY };
    }
    const payments = cardPaymentsLeft(bill, changes);
    const cardPaid = totalOf(payments);
    const cardBack = excessOf(cardPaid, rest);
    const cardRefunds = takeLastFirst(payments, cardBack);
    const toCharge = excessOf(rest, cardPaid);
    return { creditsUsed, cardRefunds, creditReturns, toCharge };
}
