import type { Set } from 'immutable';

import type { MenuItemId } from '../restaurants/menu-item-id';
import type { Money } from '../system/money/numbers';
import { unreachable } from '../system/validation/unreachable';
import type { PromotionPercent } from './numbers';
import { PromotionTarget } from './promotion-target';

/**
 * What a promotion gives, of the kinds the decision records name: an amount off the food (spend
 * X, save Y) or off the delivery fee (cheaper delivery, a code for the delivery fee only), a
 * percentage off the food (a first-order offer) or off certain dishes (an item deal), free
 * delivery, cashback at the promotion's own rate, credits as a reward, and a free dish from a
 * stamp card (FND-65, FND-66, FND-71, FND-100). The amounts are data, which each promotion sets.
 */
export const BenefitKind = {
    /** A fixed amount off one price part. */
    AmountOff: 'amountOff',
    /** A percentage off the food. */
    PercentOffFood: 'percentOffFood',
    /** A percentage off certain dishes: an item-level deal. */
    PercentOffDishes: 'percentOffDishes',
    /** No delivery fee. */
    FreeDelivery: 'freeDelivery',
    /** Credits on the delivered order, at the promotion's rate (FND-66). */
    Cashback: 'cashback',
    /** Credits as a reward, such as from a campaign or a stamp card (FND-66). */
    CreditsReward: 'creditsReward',
    /** A free dish, as a stamp card's reward (FND-100). */
    FreeDish: 'freeDish',
} as const;

/** One of the values of {@link BenefitKind}. */
export type BenefitKind = (typeof BenefitKind)[keyof typeof BenefitKind];

/** A fixed amount off the food or the delivery fee. */
export interface IAmountOff {
    /** Always {@link BenefitKind.AmountOff}. */
    readonly kind: typeof BenefitKind.AmountOff;
    /** The price part it comes off. */
    readonly target: PromotionTarget;
    /** How much it takes off, above 0. */
    readonly amount: Money;
}

/** A percentage off the food, as a first-order offer may give (FND-100). */
export interface IPercentOffFood {
    /** Always {@link BenefitKind.PercentOffFood}. */
    readonly kind: typeof BenefitKind.PercentOffFood;
    /** The percentage. */
    readonly percent: PromotionPercent;
}

/** A percentage off certain dishes of the restaurant, as an item-level deal gives. */
export interface IPercentOffDishes {
    /** Always {@link BenefitKind.PercentOffDishes}. */
    readonly kind: typeof BenefitKind.PercentOffDishes;
    /** The dishes it takes the percentage off, one at least. */
    readonly menuItemIds: Set<MenuItemId>;
    /** The percentage. */
    readonly percent: PromotionPercent;
}

/** A free dish, as a restaurant's stamp card may reward (FND-100). */
export interface IFreeDish {
    /** Always {@link BenefitKind.FreeDish}. */
    readonly kind: typeof BenefitKind.FreeDish;
    /** The dish. */
    readonly menuItemId: MenuItemId;
}

/** No delivery fee. */
export interface IFreeDelivery {
    /** Always {@link BenefitKind.FreeDelivery}. */
    readonly kind: typeof BenefitKind.FreeDelivery;
}

/** Cashback as credits on the delivered order, at the promotion's own rate (FND-66). */
export interface ICashback {
    /** Always {@link BenefitKind.Cashback}. */
    readonly kind: typeof BenefitKind.Cashback;
    /** The rate, as a whole percentage. */
    readonly percent: PromotionPercent;
}

/** A fixed amount of credits as a reward (FND-66). */
export interface ICreditsReward {
    /** Always {@link BenefitKind.CreditsReward}. */
    readonly kind: typeof BenefitKind.CreditsReward;
    /** How many credits, above 0. */
    readonly amount: Money;
}

/** What a promotion gives. */
export type PromotionBenefit =
    | IAmountOff
    | IPercentOffFood
    | IPercentOffDishes
    | IFreeDelivery
    | ICashback
    | ICreditsReward
    | IFreeDish;

/** Whether a benefit is well formed: an amount above 0 where it has one. */
export function isBenefitValid(benefit: PromotionBenefit): boolean {
    switch (benefit.kind) {
        case BenefitKind.AmountOff:
        case BenefitKind.CreditsReward:
            return benefit.amount > 0;
        case BenefitKind.PercentOffDishes:
            return !benefit.menuItemIds.isEmpty();
        case BenefitKind.PercentOffFood:
        case BenefitKind.FreeDelivery:
        case BenefitKind.Cashback:
        case BenefitKind.FreeDish:
            return true;
        default:
            return unreachable(benefit);
    }
}

/** Whether a benefit comes off the delivery fee only (FND-71). */
export function isDeliveryFeeOnly(benefit: PromotionBenefit): boolean {
    return (
        benefit.kind === BenefitKind.FreeDelivery ||
        (benefit.kind === BenefitKind.AmountOff && benefit.target === PromotionTarget.DeliveryFee)
    );
}
