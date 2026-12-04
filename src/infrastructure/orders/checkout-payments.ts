import type {
    AddTipFailure,
    PlaceCheckoutFailure,
} from '../../application-core/orders/checkout-api';
import type { IPlaceCheckoutRequest } from '../../application-core/orders/checkout-request';
import type { IAddTipRequest } from '../../application-core/orders/tip-request';
import type { RandomSource } from '../../application-core/system/randomness/random-source';
import type { CustomerId } from '../../domain/account/customer-id';
import type { CreditSpendId } from '../../domain/credits/credit-spend-id';
import type { AfterDeliveryTip } from '../../domain/orders/pricing/after-delivery-tip';
import { TipPaidWith } from '../../domain/orders/pricing/after-delivery-tip';
import { PaymentMethod } from '../../domain/orders/pricing/payment-choice';
import type { PaymentId } from '../../domain/payments/payment-id';
import { PaymentPurpose } from '../../domain/payments/payment-purpose';
import type { OrderId } from '../../domain/system/ids/order-id';
import { NO_MONEY } from '../../domain/system/money/money';
import type { Money } from '../../domain/system/money/numbers';
import type { Result } from '../../domain/system/results/result';
import { succeed } from '../../domain/system/results/result';
import type { Instant } from '../../domain/system/time/instant';
import { unreachable } from '../../domain/system/validation/unreachable';
import type { ICheckoutServices, IPricedCheckout } from './checkout-pricing';
import type { IStoredBill } from './persisted-order-bill';

/** What paid for an order as it was placed: its card payment and its credit spend, if any. */
export interface IOrderPayments {
    /** The card payment, or null when no card paid anything. */
    readonly cardPaymentId: PaymentId | null;
    /** What the card was charged; nothing when no card paid. */
    readonly cardAmount: Money;
    /** The credit spend, or null when no credits were used. */
    readonly creditSpendId: CreditSpendId | null;
}

/** An order to pay for as it is placed. */
export interface IOrderToPay {
    /** The customer who places it. */
    readonly customerId: CustomerId;
    /** The ID the order will be made under. */
    readonly orderId: OrderId;
    /** What checkout sent. */
    readonly request: IPlaceCheckoutRequest;
    /** Its price parts and promotions. */
    readonly priced: IPricedCheckout;
}

/** A tip after delivery to pay for. */
export interface ITipToPay {
    /** The customer who adds it. */
    readonly customerId: CustomerId;
    /** What the customer sent. */
    readonly request: IAddTipRequest;
    /** When it is added. */
    readonly now: Instant;
}

const NOTHING_PAID: IOrderPayments = Object.freeze({
    cardPaymentId: null,
    cardAmount: NO_MONEY,
    creditSpendId: null,
});

/**
 * Gives back what paid for an order that does not go ahead (FND-69, FND-100): the rest of its
 * card payment to the card, and its credits with their original expiry dates. It is safe to
 * repeat: what came back already does not come back again.
 */
export const giveBack = (
    services: ICheckoutServices,
    random: RandomSource,
    stored: IStoredBill,
): Promise<void> =>
    giveBackFor(services, random, stored.customerId, {
        cardPaymentId: stored.bill.cardPaymentId,
        cardAmount: stored.bill.cardCharged(),
        creditSpendId: stored.bill.creditSpendId,
    });

/** Gives back a customer's card payment and credit spend, whichever there are. */
export async function giveBackFor(
    services: ICheckoutServices,
    random: RandomSource,
    customerId: CustomerId,
    paid: IOrderPayments,
): Promise<void> {
    if (paid.cardPaymentId !== null) {
        const idempotencyKey = random.newId('IdempotencyKey');
        await services.cards.refund(customerId, {
            paymentId: paid.cardPaymentId,
            amount: paid.cardAmount,
            idempotencyKey,
        });
    }
    if (paid.creditSpendId !== null) {
        const idempotencyKey = random.newId('IdempotencyKey');
        await services.credits.returnSpend(customerId, {
            idempotencyKey,
            spendId: paid.creditSpendId,
        });
    }
}

/** Spends the credits chosen for an order, if any (FND-67). */
async function spendCredits(
    services: ICheckoutServices,
    order: IOrderToPay,
): Promise<Result<CreditSpendId | null, PlaceCheckoutFailure>> {
    const parts = order.priced.priceParts;
    if (parts.creditsUsed === NO_MONEY) {
        return succeed(null);
    }
    return services.credits.spend(order.customerId, {
        idempotencyKey: order.request.idempotencyKey,
        orderId: order.orderId,
        amount: parts.creditsUsed,
        orderTotal: parts.total(),
    });
}

/** Charges the card in full for what the credits leave, if a card pays something (FND-100). */
async function chargeCard(
    services: ICheckoutServices,
    order: IOrderToPay,
): Promise<Result<PaymentId | null, PlaceCheckoutFailure>> {
    const { payment, idempotencyKey } = order.request;
    const amount = order.priced.priceParts.toPay();
    if (payment.method !== PaymentMethod.Card || amount === NO_MONEY) {
        return succeed(null);
    }
    return services.cards.charge(order.customerId, {
        cardId: payment.cardId,
        amount,
        purpose: PaymentPurpose.Order,
        idempotencyKey,
    });
}

/**
 * Pays for an order as it is placed: spends the credits chosen, charges a card in full for the
 * rest, and counts the promo code's use (FND-67, FND-71, FND-100). If a step is refused, what the
 * steps before it did is given back, and the refusal is returned. Each step carries the order's
 * idempotency key, so a retry pays once.
 */
export async function payForOrder(
    services: ICheckoutServices,
    random: RandomSource,
    order: IOrderToPay,
): Promise<Result<IOrderPayments, PlaceCheckoutFailure>> {
    const spent = await spendCredits(services, order);
    if (!spent.isOk) {
        return spent;
    }
    const withCredits: IOrderPayments = { ...NOTHING_PAID, creditSpendId: spent.value };
    const charged = await chargeCard(services, order);
    if (!charged.isOk) {
        await giveBackFor(services, random, order.customerId, withCredits);
        return charged;
    }
    const cardAmount = charged.value === null ? NO_MONEY : order.priced.priceParts.toPay();
    const paid: IOrderPayments = { ...withCredits, cardPaymentId: charged.value, cardAmount };
    const { promotions } = order.priced;
    const key = order.request.idempotencyKey;
    const redeemed = await services.promotions.redeem(promotions, order.orderId, key);
    if (!redeemed.isOk) {
        await giveBackFor(services, random, order.customerId, paid);
        return redeemed;
    }
    return succeed(paid);
}

/**
 * Pays a tip after delivery, by a saved card or with credits, all of it for the driver (FND-80);
 * the request's idempotency key pays it once.
 */
export async function payTip(
    services: ICheckoutServices,
    tip: ITipToPay,
): Promise<Result<AfterDeliveryTip, AddTipFailure>> {
    const { customerId, request, now } = tip;
    const { amount, payment, idempotencyKey } = request;
    switch (payment.paidWith) {
        case TipPaidWith.Card: {
            const charged = await services.cards.charge(customerId, {
                cardId: payment.cardId,
                amount,
                purpose: PaymentPurpose.DriverTip,
                idempotencyKey,
            });
            return charged.isOk
                ? succeed({
                      paidWith: TipPaidWith.Card,
                      amount,
                      paymentId: charged.value,
                      addedAt: now,
                  })
                : charged;
        }
        case TipPaidWith.Credits: {
            const spent = await services.credits.spend(customerId, {
                idempotencyKey,
                orderId: request.orderId,
                amount,
                orderTotal: amount,
            });
            return spent.isOk
                ? succeed({
                      paidWith: TipPaidWith.Credits,
                      amount,
                      spendId: spent.value,
                      addedAt: now,
                  })
                : spent;
        }
        default:
            return unreachable(payment);
    }
}
