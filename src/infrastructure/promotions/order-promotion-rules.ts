import type { List } from 'immutable';

import type { CustomerId } from '../../domain/account/customer-id';
import { CreditSource } from '../../domain/credits/credit-source';
import type { ICodeUseCounts } from '../../domain/promotions/promo-code-check';
import { checkPromoCode } from '../../domain/promotions/promo-code-check';
import type { CodeConditionFailure } from '../../domain/promotions/promo-code-check';
import { percentToNearestTen } from '../../domain/promotions/amounts';
import type { Promotion } from '../../domain/promotions/promotion';
import { BenefitKind } from '../../domain/promotions/promotion-benefit';
import type { IPromotionOrder } from '../../domain/promotions/promotion-order';
import type { StampRewardId } from '../../domain/promotions/stamp-reward-id';
import type { IStackPart, IStackPrices } from '../../domain/promotions/promotion-stack';
import { sumMoney } from '../../domain/system/money/money';
import type { Money } from '../../domain/system/money/numbers';
import type { Result } from '../../domain/system/results/result';
import { required } from '../../domain/system/validation/required';
import type { Instant } from '../../domain/system/time/instant';

/**
 * An order as the Promotions fake prices it on the backend's side, for the Orders fake: its parts
 * with their places and food, its delivery fee, the one promo code typed, and who orders it.
 */
export interface IOrderToPromote extends IStackPrices {
    /** The customer who orders it. */
    readonly customerId: CustomerId;
    /** The one promo code typed at checkout, or null for none (FND-70). */
    readonly promoCode: string | null;
    /**
     * The free-dish stamp reward claimed at checkout, or null for none (U189). An order already
     * placed gets the one it was placed with, without naming it.
     */
    readonly freeDishReward: StampRewardId | null;
    /** Whether the customer has the member's benefits (FND-78). */
    readonly isMember: boolean;
    /** Whether the customer is new, for the first-order offer and new-customer codes. */
    readonly isNewCustomer: boolean;
    /** When it is priced or placed. */
    readonly at: Instant;
}

/**
 * The order as one of its parts reads it for a promotion: that part's place, and the food of
 * every part the promotion's scope includes, which a minimum is checked against (FND-100, U188).
 */
function promotionOrderOf(
    order: IOrderToPromote,
    part: IStackPart,
    promotion: Promotion,
): IPromotionOrder {
    const inScope = order.parts.filter((each) => promotion.scope.includes(each.place));
    const food = inScope.map((each) => each.foodTotal);
    return {
        ...part.place,
        foodTotal: sumMoney(food),
        isMember: order.isMember,
        isNewCustomer: order.isNewCustomer,
    };
}

/**
 * Whether an automatic promotion applies to an order (FND-70, U188): it fits one of its parts at
 * least, with the food of the parts within its scope.
 */
export function fitsOrder(promotion: Promotion, order: IOrderToPromote): boolean {
    return order.parts.some((part) => {
        const asPart = promotionOrderOf(order, part, promotion);
        return promotion.fitsAutomatically(asPart, order.at);
    });
}

/**
 * Checks a promo code against an order condition by condition (FND-71): it applies when one of
 * the order's parts meets every condition; otherwise the refusal names the condition that stops
 * it at the first part.
 */
export function checkCodeForOrder(
    promotion: Promotion,
    order: IOrderToPromote,
    uses: ICodeUseCounts,
): Result<Promotion, CodeConditionFailure> {
    const checks = order.parts.map((part) => {
        const asPart = promotionOrderOf(order, part, promotion);
        return checkPromoCode(promotion, {
            order: asPart,
            customerId: order.customerId,
            uses,
            at: order.at,
        });
    });
    const passed = checks.find((check) => check.isOk);
    return passed ?? required(checks[0], "an order's first part");
}

/** Credits a delivered order earns from one promotion: the promotion, its source and amount. */
export interface ICreditsEarned {
    /** The promotion: a cashback, or a campaign or other automatic promotion with a reward. */
    readonly promotion: Promotion;
    /** Where the credits come from: cashback, or a promotion's reward (FND-66). */
    readonly source: typeof CreditSource.Cashback | typeof CreditSource.PromotionReward;
    /** The credits it grants, above 0. */
    readonly amount: Money;
}

/** The credits one promotion that applied to a delivered order earns, if it earns any. */
function creditsFrom(promotion: Promotion, foodAfterPromotions: Money): readonly ICreditsEarned[] {
    const { benefit } = promotion;
    if (benefit.kind === BenefitKind.CreditsReward) {
        return [{ promotion, source: CreditSource.PromotionReward, amount: benefit.amount }];
    }
    if (benefit.kind !== BenefitKind.Cashback) {
        return [];
    }
    const amount = percentToNearestTen(foodAfterPromotions, benefit.percent);
    return amount > 0 ? [{ promotion, source: CreditSource.Cashback, amount }] : [];
}

/**
 * The credits a delivered order earns from the automatic promotions that applied to it when
 * placed (FND-66, FND-100): each cashback gives its percentage of the food total after
 * promotions, rounded to the nearest 10 ALL, and grants nothing when that rounds to nothing
 * (U168, U187); each campaign or other automatic promotion whose reward is credits gives its
 * amount, as a stamp card's Nth stamp does (U165).
 */
export function creditsEarnedOf(
    promotions: List<Promotion>,
    order: IOrderToPromote,
    foodAfterPromotions: Money,
): readonly ICreditsEarned[] {
    return promotions
        .filter((promotion) => fitsOrder(promotion, order))
        .toArray()
        .flatMap((promotion) => creditsFrom(promotion, foodAfterPromotions));
}
