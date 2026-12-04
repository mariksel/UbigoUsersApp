import type { AddOnPaymentFailure } from '../../application-core/orders/delivery-parts-api';
import type { IAddToDeliveryRequest } from '../../application-core/orders/delivery-request';
import type { RandomSource } from '../../application-core/system/randomness/random-source';
import type { CustomerId } from '../../domain/account/customer-id';
import { excessOf } from '../../domain/credits/amounts';
import { CreditFailure } from '../../domain/credits/credit-failure';
import type { CreditSpendId } from '../../domain/credits/credit-spend-id';
import type { CardId } from '../../domain/payments/card-id';
import type { PaymentId } from '../../domain/payments/payment-id';
import { PaymentPurpose } from '../../domain/payments/payment-purpose';
import { DeliveryFee } from '../../domain/orders/pricing/delivery-fee';
import { Fulfilment } from '../../domain/orders/pricing/fulfilment';
import type { PriceParts } from '../../domain/orders/pricing/price-parts';
import type { TipChoice } from '../../domain/orders/pricing/tip-choice';
import { TipKind } from '../../domain/orders/pricing/tip-choice';
import { NO_MONEY, sumMoney } from '../../domain/system/money/money';
import type { Money } from '../../domain/system/money/numbers';
import { toMoney } from '../../domain/system/money/numbers';
import type { Result } from '../../domain/system/results/result';
import { fail, succeed } from '../../domain/system/results/result';
import type { Instant } from '../../domain/system/time/instant';
import type { IBillChange, IMoneyMove } from './bill-changes';
import { cardPaymentsLeft, creditSpendsLeft, currentPartsOf, settleMoney } from './bill-changes';
import type { ICheckoutCustomer, ICheckoutServices, IRepricing } from './checkout-pricing';
import { priceParts, promotionsRequestOf } from './checkout-pricing';
import type { IPartNow } from './order-now';
import type { IStoredOrder } from './persisted-order';
import type { IStoredBill } from './persisted-order-bill';
import type { IPricedStop } from './pricing-rules';
import { deliveryFeeNow } from './pricing-rules';
import { RestaurantKind } from '../../domain/restaurants/restaurant-kind';

/** What settling an order's money needs: the money fakes, and randomness for their keys. */
export interface ISettling {
    /** Cards, credits, promotions and memberships on the backend's side. */
    readonly services: ICheckoutServices;
    /** Randomness, for each call's key. */
    readonly random: RandomSource;
}

/** A part now as the pricing rules see a stop. */
function stopNowOf(part: IPartNow): IPricedStop {
    const prices = part.lines.map((line) => line.linePrice());
    return {
        restaurantId: part.sample.restaurant.id,
        isUbigoWarehouse: part.sample.restaurant.kind === RestaurantKind.Ubigo,
        foodTotal: sumMoney(prices),
        normalDeliveryFee: part.normalDeliveryFee,
    };
}

/** The tip an order keeps as it changes: the amount chosen at checkout (FND-80). */
const tipKept = (amount: Money): TipChoice =>
    amount === NO_MONEY ? { kind: TipKind.None } : { kind: TipKind.Custom, amount };

/** Gives back to each card payment and each credit spend what a settlement takes off. */
async function moveMoneyBack(
    settling: ISettling,
    customerId: CustomerId,
    cardRefunds: readonly IMoneyMove<PaymentId>[],
    creditReturns: readonly IMoneyMove<CreditSpendId>[],
): Promise<void> {
    const { services, random } = settling;
    for (const refund of cardRefunds) {
        const idempotencyKey = random.newId('IdempotencyKey');
        await services.cards.refund(customerId, {
            paymentId: refund.id,
            amount: refund.amount,
            idempotencyKey,
        });
    }
    for (const back of creditReturns) {
        const idempotencyKey = random.newId('IdempotencyKey');
        await services.credits.returnPart(customerId, {
            spendId: back.id,
            amount: back.amount,
            idempotencyKey,
        });
    }
}

/**
 * Gives back everything still paid for an order that does not go ahead (FND-69, FND-100, U167,
 * U189, U194): what is left of each card payment, to its card; what is still spent of each
 * credit spend, with its original expiry; the use of its promo code; and, when asked, as when it
 * dropped before its restaurant accepted it, the free-dish reward it was placed with. Safe to
 * repeat.
 */
export async function giveBackAll(
    settling: ISettling,
    stored: IStoredBill,
    isRewardReturned: boolean,
): Promise<void> {
    const { bill, changes, customerId } = stored;
    const payments = cardPaymentsLeft(bill, changes).filter((payment) => payment.amount > 0);
    const spends = creditSpendsLeft(bill, changes).filter((spend) => spend.amount > 0);
    await moveMoneyBack(settling, customerId, payments, spends);
    await settling.services.promotions.releaseCode(bill.orderId);
    if (isRewardReturned) {
        await settling.services.promotions.releaseReward(bill.orderId);
    }
}

/** Charges a card order's card more, as for a dearer substitute (U175), if it can. */
async function chargeMore(
    settling: ISettling,
    stored: IStoredBill,
    amount: Money,
): Promise<IMoneyMove<PaymentId> | null> {
    const cardId: CardId | null = stored.pricing?.cardId ?? null;
    if (amount === NO_MONEY || cardId === null) {
        return null;
    }
    const idempotencyKey = settling.random.newId('IdempotencyKey');
    const charged = await settling.services.cards.charge(stored.customerId, {
        cardId,
        amount,
        purpose: PaymentPurpose.Order,
        idempotencyKey,
    });
    return charged.isOk ? { id: charged.value, amount } : null;
}

/** An order's parts priced again as they stand now, or undefined when they cannot be. */
async function repriced(
    settling: ISettling,
    stored: IStoredBill,
    order: IStoredOrder,
    parts: readonly IPartNow[],
    customer: ICheckoutCustomer,
): Promise<PriceParts | undefined> {
    const pricing = stored.pricing;
    if (pricing === null || parts.length === 0) {
        return undefined;
    }
    const current = currentPartsOf(stored.bill, stored.changes);
    const isPickup = pricing.fulfilment === Fulfilment.Pickup;
    const stops = parts.map(stopNowOf);
    const repricing: IRepricing = {
        customer,
        fulfilment: pricing.fulfilment,
        parts,
        deliveryFee: isPickup
            ? DeliveryFee.none()
            : deliveryFeeNow(current.deliveryFee, stops, pricing.isMember),
        deliveryAddress: order.order.deliveryAddress,
        promoCode: pricing.promoCode,
        freeDishReward: null,
        isMember: pricing.isMember,
        tip: tipKept(current.tip),
        creditsToUse: NO_MONEY,
        placedOrderId: order.order.id,
    };
    const priced = await priceParts(settling.services, repricing);
    if (priced.isOk) {
        return priced.value.priceParts;
    }
    const withoutCode = await priceParts(settling.services, { ...repricing, promoCode: null });
    return withoutCode.isOk ? withoutCode.value.priceParts : undefined;
}

/**
 * What pricing an order again came to: the bill with the change, or undefined when the total is
 * the same or the order cannot be priced again; and whether the card refused what it costs more.
 */
export interface IRepricedBill {
    /** The bill with the change, or undefined when nothing changed. */
    readonly stored: IStoredBill | undefined;
    /** Whether the card refused the extra a dearer substitute costs, so nothing changed (U211). */
    readonly isChargeRefused: boolean;
}

/** Nothing changed by pricing an order again. */
const UNCHANGED: IRepricedBill = Object.freeze({ stored: undefined, isChargeRefused: false });

/** The card refused the extra, so nothing changed (U211). */
const CHARGE_REFUSED: IRepricedBill = Object.freeze({ stored: undefined, isChargeRefused: true });

/**
 * Prices an order again as its parts stand now and settles the difference (FND-59, FND-61,
 * FND-77, FND-87, FND-100, U147, U148, U175, U176, U211): when its total went down, the card, or
 * the cash due, goes down first, the last card payment refunded first, and credits come back only
 * beyond it; when it went up, as for a dearer substitute, a card order's card is charged the
 * difference first, and a cash order's cash due grows. The promotions use the terms valid when
 * the order was placed, a code that no longer qualifies drops out, and the tip stays the amount
 * chosen. When the card refuses the difference nothing changes, and the result says so, so the
 * substitute can be taken back.
 */
export async function repriceBill(
    settling: ISettling,
    stored: IStoredBill,
    order: IStoredOrder,
    parts: readonly IPartNow[],
    now: Instant,
): Promise<IRepricedBill> {
    const pricing = stored.pricing;
    if (pricing === null) {
        return UNCHANGED;
    }
    const customer: ICheckoutCustomer = {
        customerId: stored.customerId,
        earlierOrderCount: pricing.earlierOrderCount,
        now: order.order.placedAt,
    };
    const prices = await repriced(settling, stored, order, parts, customer);
    const current = currentPartsOf(stored.bill, stored.changes);
    if (prices === undefined || prices.total() === current.total()) {
        return UNCHANGED;
    }
    const newTotal = prices.total();
    const settlement = settleMoney(stored.bill, stored.changes, newTotal);
    const charge = await chargeMore(settling, stored, settlement.toCharge);
    if (settlement.toCharge > NO_MONEY && pricing.cardId !== null && charge === null) {
        return CHARGE_REFUSED;
    }
    await moveMoneyBack(
        settling,
        stored.customerId,
        settlement.cardRefunds,
        settlement.creditReturns,
    );
    const change: IBillChange = Object.freeze({
        key: settling.random.newId('IdempotencyKey'),
        at: now,
        priceParts: prices.withCredits(settlement.creditsUsed),
        charge,
        spend: null,
        cardRefunds: settlement.cardRefunds,
        creditReturns: settlement.creditReturns,
    });
    const changed: IStoredBill = Object.freeze({
        ...stored,
        changes: [...stored.changes, change],
    });
    return Object.freeze({ stored: changed, isChargeRefused: false });
}

/** What an addition's money is: the credits chosen for it, and what the card pays of it. */
interface IAdditionShare {
    readonly credits: Money;
    readonly toCard: Money;
}

/** Spends the credits chosen for an addition, if any, under the addition's key. */
async function spendOnAddition(
    settling: ISettling,
    stored: IStoredBill,
    request: IAddToDeliveryRequest,
    share: IAdditionShare,
): Promise<Result<IMoneyMove<CreditSpendId> | null, AddOnPaymentFailure>> {
    if (share.credits === NO_MONEY) {
        return succeed(null);
    }
    const spent = await settling.services.credits.spend(stored.customerId, {
        idempotencyKey: request.idempotencyKey,
        orderId: stored.bill.orderId,
        amount: share.credits,
        orderTotal: toMoney(share.credits + share.toCard),
    });
    return spent.isOk ? succeed({ id: spent.value, amount: share.credits }) : spent;
}

/** Charges a card order's card what the credits do not pay of an addition. */
async function chargeForAddition(
    settling: ISettling,
    stored: IStoredBill,
    amount: Money,
): Promise<Result<IMoneyMove<PaymentId> | null, AddOnPaymentFailure>> {
    const cardId = stored.pricing?.cardId ?? null;
    if (amount === NO_MONEY || cardId === null) {
        return succeed(null);
    }
    const idempotencyKey = settling.random.newId('IdempotencyKey');
    const charged = await settling.services.cards.charge(stored.customerId, {
        cardId,
        amount,
        purpose: PaymentPurpose.Order,
        idempotencyKey,
    });
    return charged.isOk ? succeed({ id: charged.value, amount }) : charged;
}

/**
 * Pays for items added to a placed order as the order is paid (FND-100, U158, U163): the order is
 * priced with them, its promotions by the terms valid when it was placed, so the added
 * restaurant's automatic deals apply and the order's code extends to them when it can; the
 * credits the customer chose go toward the difference, up to it, and the rest is charged to the
 * order's card, or added to the cash due. A refused card takes nothing, and the credits come
 * back. The bill's change, or null when the order costs no more or cannot be priced again, so
 * nothing is to pay.
 */
export async function payAddition(
    settling: ISettling,
    stored: IStoredBill,
    order: IStoredOrder,
    parts: readonly IPartNow[],
    request: IAddToDeliveryRequest,
    now: Instant,
): Promise<Result<IBillChange | null, AddOnPaymentFailure>> {
    const pricing = stored.pricing;
    if (pricing === null) {
        return succeed(null);
    }
    const customer: ICheckoutCustomer = {
        customerId: stored.customerId,
        earlierOrderCount: pricing.earlierOrderCount,
        now: order.order.placedAt,
    };
    const prices = await repriced(settling, stored, order, parts, customer);
    const current = currentPartsOf(stored.bill, stored.changes);
    if (prices === undefined) {
        return succeed(null);
    }
    const newTotal = prices.total();
    const currentTotal = current.total();
    const extra = excessOf(newTotal, currentTotal);
    if (extra === NO_MONEY) {
        return succeed(null);
    }
    const credits = request.creditsToUse ?? NO_MONEY;
    if (credits > extra) {
        return fail(CreditFailure.OverOrderTotal);
    }
    const toCard = toMoney(extra - credits);
    const spend = await spendOnAddition(settling, stored, request, { credits, toCard });
    if (!spend.isOk) {
        return spend;
    }
    const charge = await chargeForAddition(settling, stored, toCard);
    if (!charge.isOk) {
        await giveBackAddition(settling, stored.customerId, { charge: null, spend: spend.value });
        return charge;
    }
    const creditsUsed = toMoney(current.creditsUsed + credits);
    const change: IBillChange = Object.freeze({
        key: request.idempotencyKey,
        at: now,
        priceParts: prices.withCredits(creditsUsed),
        charge: charge.value,
        spend: spend.value,
        cardRefunds: [],
        creditReturns: [],
    });
    return succeed(change);
}

/** Gives back what paid for an addition that could not be made: its charge and its credits. */
export async function giveBackAddition(
    settling: ISettling,
    customerId: CustomerId,
    paid: Pick<IBillChange, 'charge' | 'spend'>,
): Promise<void> {
    const { services, random } = settling;
    if (paid.charge !== null) {
        const idempotencyKey = random.newId('IdempotencyKey');
        await services.cards.refund(customerId, {
            paymentId: paid.charge.id,
            amount: paid.charge.amount,
            idempotencyKey,
        });
    }
    if (paid.spend !== null) {
        const idempotencyKey = random.newId('IdempotencyKey');
        await services.credits.returnSpend(customerId, { spendId: paid.spend.id, idempotencyKey });
    }
}

/**
 * Records what a delivered order earns with the promotions, once (FND-66, FND-100, U165, U168):
 * a stamp for each of its restaurants, and cashback on its food total after promotions.
 */
export async function recordDelivered(
    settling: ISettling,
    stored: IStoredBill,
    order: IStoredOrder,
    parts: readonly IPartNow[],
    now: Instant,
): Promise<IStoredBill> {
    const pricing = stored.pricing;
    if (pricing === null || stored.deliveredAt !== null) {
        return stored;
    }
    const current = currentPartsOf(stored.bill, stored.changes);
    const request = promotionsRequestOf(
        {
            customer: {
                customerId: stored.customerId,
                earlierOrderCount: pricing.earlierOrderCount,
                now: order.order.placedAt,
            },
            fulfilment: pricing.fulfilment,
            parts,
            deliveryFee: current.deliveryFee,
            deliveryAddress: order.order.deliveryAddress,
            promoCode: pricing.promoCode,
            freeDishReward: null,
            isMember: pricing.isMember,
            tip: tipKept(current.tip),
            creditsToUse: NO_MONEY,
            placedOrderId: order.order.id,
        },
        pricing.promoCode,
    );
    const food = current.foodAfterPromotions();
    await settling.services.promotions.recordDelivered(request, order.order.id, food);
    return Object.freeze({ ...stored, deliveredAt: now });
}
