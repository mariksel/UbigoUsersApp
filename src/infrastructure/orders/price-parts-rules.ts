import { List } from 'immutable';

import { CreditFailure } from '../../domain/credits/credit-failure';
import { OrderFailure } from '../../domain/orders/order-failure';
import type { DeliveryFee } from '../../domain/orders/pricing/delivery-fee';
import { PromotionTarget } from '../../domain/promotions/promotion-target';
import { Fulfilment } from '../../domain/orders/pricing/fulfilment';
import type { IPriceDiscount } from '../../domain/orders/pricing/price-discount';
import { PriceParts } from '../../domain/orders/pricing/price-parts';
import type { TipChoice } from '../../domain/orders/pricing/tip-choice';
import { TipKind } from '../../domain/orders/pricing/tip-choice';
import { NO_MONEY, sumMoney } from '../../domain/system/money/money';
import type { Money } from '../../domain/system/money/numbers';
import { toMoney } from '../../domain/system/money/numbers';
import type { Result } from '../../domain/system/results/result';
import { fail, succeed } from '../../domain/system/results/result';
import { unreachable } from '../../domain/system/validation/unreachable';
import { percentTipOf, serviceFeeOf } from './pricing-rules';

/** Why an order's price parts could not be put together. */
export type PricePartsFailure =
    typeof OrderFailure.TipNotOffered | typeof CreditFailure.OverOrderTotal;

/** What the price parts are put together from, once the fee and the promotions are known. */
export interface IPricePartsInput {
    /** Delivery or pickup. */
    readonly fulfilment: Fulfilment;
    /** The items at their prices, Ubigo products included, before any discount. */
    readonly foodTotal: Money;
    /** The delivery fee, from `deliveryFeeOf`. */
    readonly deliveryFee: DeliveryFee;
    /** Each promotion's discount, from the promotions that apply. */
    readonly discounts: readonly IPriceDiscount[];
    /** The tip the customer chose. */
    readonly tip: TipChoice;
    /** The credits the customer chose to use; nothing when "Use credits" is off. */
    readonly creditsToUse: Money;
}

/**
 * What a tip choice comes to (FND-80, FND-100): a quick choice is its percentage of the food total
 * after promotions, rounded up to the next 10 ALL; a pickup order offers no tip.
 */
export function tipAmountOf(
    choice: TipChoice,
    foodAfterPromotions: Money,
    fulfilment: Fulfilment,
): Result<Money, typeof OrderFailure.TipNotOffered> {
    if (choice.kind !== TipKind.None && fulfilment === Fulfilment.Pickup) {
        return fail(OrderFailure.TipNotOffered);
    }
    switch (choice.kind) {
        case TipKind.None:
            return succeed(NO_MONEY);
        case TipKind.Percent: {
            const amount = percentTipOf(foodAfterPromotions, choice.percent);
            return succeed(amount);
        }
        case TipKind.Custom:
            return succeed(choice.amount);
        default:
            return unreachable(choice);
    }
}

/** The food total less the discounts that come off the food. */
function foodAfter(foodTotal: Money, discounts: readonly IPriceDiscount[]): Money {
    const amounts = discounts
        .filter((discount) => discount.target === PromotionTarget.Food)
        .map((discount) => discount.amount);
    const off = sumMoney(amounts);
    return toMoney(foodTotal - off);
}

/**
 * An order's price parts (REQ-CHK-3): the food total and delivery fee as given, each promotion's
 * discount, the service fee and the tip of the food total after promotions (FND-81, FND-80,
 * FND-100), and the credits chosen, which may pay everything, the service fee and tip included,
 * but no more than the total (FND-67, FND-100).
 */
export function pricePartsOf(input: IPricePartsInput): Result<PriceParts, PricePartsFailure> {
    const { fulfilment, foodTotal } = input;
    const foodAfterPromotions = foodAfter(foodTotal, input.discounts);
    const tip = tipAmountOf(input.tip, foodAfterPromotions, fulfilment);
    if (!tip.isOk) {
        return tip;
    }
    const discounts = List(input.discounts);
    const parts = PriceParts.create({
        foodTotal,
        deliveryFee: input.deliveryFee,
        serviceFee: serviceFeeOf(foodAfterPromotions, fulfilment),
        discounts,
        tip: tip.value,
        creditsUsed: NO_MONEY,
    });
    if (input.creditsToUse > parts.total()) {
        return fail(CreditFailure.OverOrderTotal);
    }
    const withCredits = parts.withCredits(input.creditsToUse);
    return succeed(withCredits);
}
