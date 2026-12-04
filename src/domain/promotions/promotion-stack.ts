import { List } from 'immutable';

import type { MenuItemId } from '../restaurants/menu-item-id';
import { sumMoney } from '../system/money/money';
import type { Money } from '../system/money/numbers';
import { toMoney } from '../system/money/numbers';
import { unreachable } from '../system/validation/unreachable';
import { lessMoneyOrNone, percentToNearestTen, smallerOf } from './amounts';
import type { Promotion } from './promotion';
import type { PromotionBenefit } from './promotion-benefit';
import { BenefitKind } from './promotion-benefit';
import { PromotionKind } from './promotion-kind';
import type { IPromotionPlace } from './promotion-order';
import { PromotionTarget } from './promotion-target';

/** One restaurant's or shop's part of an order, as promotions come off it. */
export interface IStackPart {
    /** Where it is from, which a promotion's scope reads (FND-71, U188). */
    readonly place: IPromotionPlace;
    /** Its food total before promotions. */
    readonly foodTotal: Money;
    /** What each of its dishes comes to before promotions, for a percentage off certain dishes. */
    readonly dishTotals: ReadonlyMap<MenuItemId, Money>;
    /** The price of one of each of its dishes, before options, for a free dish (U189). */
    readonly dishPrices: ReadonlyMap<MenuItemId, Money>;
}

/** The price parts promotions come off, before any of them. */
export interface IStackPrices {
    /** Each part of the order: one, or each restaurant of a combined delivery. */
    readonly parts: readonly IStackPart[];
    /** The base delivery fee charged: nothing when it is free for a member. */
    readonly deliveryBase: Money;
    /** The surcharges for extra restaurants, together (FND-58). */
    readonly deliverySurcharges: Money;
}

/** One promotion's discount on an order, as the quote lists it (FND-70). */
export interface IPromotionDiscount {
    /** The promotion it comes from. */
    readonly promotion: Promotion;
    /** The price part it comes off. */
    readonly target: PromotionTarget;
    /** How much it takes off, above 0. */
    readonly amount: Money;
}

/** What promotions take off an order, applied in turn (FND-100). */
export interface IPromotionStack {
    /** Each discount, in the order they applied. */
    readonly discounts: List<IPromotionDiscount>;
    /** Each part's food total after promotions, in the parts' order, never below 0. */
    readonly partsLeft: List<Money>;
    /** The food total after promotions, never below 0. */
    readonly foodLeft: Money;
    /** The base delivery fee after promotions, never below 0. */
    readonly baseLeft: Money;
    /** The delivery fee after promotions, base and surcharges, never below 0. */
    readonly deliveryLeft: Money;
}

/**
 * Whether a promotion is an item-level deal, which applies first: a combo, dishes off, or a free
 * dish a stamp card rewarded (U189).
 */
export const isItemDeal = (promotion: Promotion): boolean =>
    promotion.kind === PromotionKind.Combo ||
    promotion.benefit.kind === BenefitKind.PercentOffDishes ||
    promotion.benefit.kind === BenefitKind.FreeDish;

/** A discount off one price part. */
interface IDiscountOff {
    readonly target: PromotionTarget;
    readonly amount: Money;
}

/** The food left of the parts a promotion's scope includes (FND-100, U188). */
function foodInScope(stack: IPromotionStack, inScope: readonly boolean[]): Money {
    const amounts = stack.partsLeft.filter((_, index) => inScope[index] === true);
    return sumMoney(amounts);
}

/** What the dishes a deal names come to in the parts within its scope. */
function dishesInScope(
    parts: readonly IStackPart[],
    inScope: readonly boolean[],
    menuItemIds: Iterable<MenuItemId>,
): Money {
    const ids = [...menuItemIds];
    const amounts = parts
        .filter((_, index) => inScope[index] === true)
        .flatMap((part) => ids.map((id) => part.dishTotals.get(id) ?? toMoney(0)));
    return sumMoney(amounts);
}

/**
 * What a free dish takes off: the price of one, before options, from the first part within scope
 * that has it, and never more than that dish comes to there; nothing once it is off the order.
 */
function freeDishPrice(
    parts: readonly IStackPart[],
    inScope: readonly boolean[],
    menuItemId: MenuItemId,
): Money {
    const holding = parts.find(
        (part, index) => inScope[index] === true && part.dishTotals.has(menuItemId),
    );
    const price = holding?.dishPrices.get(menuItemId) ?? toMoney(0);
    const total = holding?.dishTotals.get(menuItemId) ?? toMoney(0);
    return smallerOf(price, total);
}

/** A food discount of a percentage, rounded to the nearest 10 ALL (U187), within what is left. */
function percentOff(of: Money, percent: number, left: Money): IDiscountOff {
    const rounded = percentToNearestTen(of, percent);
    const amount = smallerOf(rounded, left);
    return { target: PromotionTarget.Food, amount };
}

/** The discount a benefit gives on what is left, or undefined when it gives none to price. */
function discountOff(
    benefit: PromotionBenefit,
    stack: IPromotionStack,
    parts: readonly IStackPart[],
    inScope: readonly boolean[],
): IDiscountOff | undefined {
    const food = foodInScope(stack, inScope);
    switch (benefit.kind) {
        case BenefitKind.AmountOff: {
            const isFood = benefit.target === PromotionTarget.Food;
            const left = isFood ? food : stack.deliveryLeft;
            return { target: benefit.target, amount: smallerOf(benefit.amount, left) };
        }
        case BenefitKind.FreeDelivery:
            return { target: PromotionTarget.DeliveryFee, amount: stack.baseLeft };
        case BenefitKind.PercentOffFood:
            return percentOff(food, benefit.percent, food);
        case BenefitKind.PercentOffDishes: {
            const dishes = dishesInScope(parts, inScope, benefit.menuItemIds);
            return percentOff(dishes, benefit.percent, food);
        }
        case BenefitKind.FreeDish: {
            const price = freeDishPrice(parts, inScope, benefit.menuItemId);
            return { target: PromotionTarget.Food, amount: smallerOf(price, food) };
        }
        case BenefitKind.Cashback:
        case BenefitKind.CreditsReward:
            return undefined;
        default:
            return unreachable(benefit);
    }
}

/** Each part's food less a discount, taken from the parts within scope in turn. */
function partsLess(
    partsLeft: List<Money>,
    inScope: readonly boolean[],
    amount: Money,
): List<Money> {
    const start = { left: amount, parts: List<Money>() };
    const taken = partsLeft.reduce((sofar, partLeft, index) => {
        if (inScope[index] !== true) {
            return { left: sofar.left, parts: sofar.parts.push(partLeft) };
        }
        const off = smallerOf(sofar.left, partLeft);
        const partAfter = lessMoneyOrNone(partLeft, off);
        const parts = sofar.parts.push(partAfter);
        return { left: lessMoneyOrNone(sofar.left, off), parts };
    }, start);
    return taken.parts;
}

/** The stack with a delivery discount taken off: the base first, then the surcharges. */
function lessDelivery(stack: IPromotionStack, amount: Money): IPromotionStack {
    const baseLeft = lessMoneyOrNone(stack.baseLeft, amount);
    const deliveryLeft = lessMoneyOrNone(stack.deliveryLeft, amount);
    return { ...stack, baseLeft, deliveryLeft };
}

/** The stack with one more promotion applied on what is left of the parts in its scope. */
function applied(
    stack: IPromotionStack,
    promotion: Promotion,
    parts: readonly IStackPart[],
): IPromotionStack {
    const inScope = parts.map((part) => promotion.scope.includes(part.place));
    if (!inScope.includes(true)) {
        return stack;
    }
    const off = discountOff(promotion.benefit, stack, parts, inScope);
    if (off === undefined || off.amount === 0) {
        return stack;
    }
    const discount: IPromotionDiscount = { promotion, ...off };
    const discounts = stack.discounts.push(discount);
    if (off.target !== PromotionTarget.Food) {
        return { ...lessDelivery(stack, off.amount), discounts };
    }
    const partsLeft = partsLess(stack.partsLeft, inScope, off.amount);
    const foodLeft = sumMoney(partsLeft);
    return { ...stack, discounts, partsLeft, foodLeft };
}

/**
 * Applies an order's promotions in the order FND-100 sets: the free dish a stamp card rewarded,
 * when one is claimed (U189), and the item-level deals first (combos, percentages off dishes),
 * then the other automatic promotions, the order-level deals such as
 * spend X, save Y, then the one promo code on what is left (FND-70). Each comes off what the ones
 * before it left: the food total never goes below 0, and delivery discounts only lower the
 * delivery fee (U166). A promotion limited to certain restaurants comes off only their items
 * (U188); free delivery removes only the base fee, the surcharges staying (U186); percentages are
 * rounded to the nearest 10 ALL, a half rounding up (U187). Within a step, promotions apply in
 * the order given. Cashback and rewards are not discounts.
 */
export function stackPromotions(
    prices: IStackPrices,
    automatic: List<Promotion>,
    code: Promotion | null,
    freeDish: Promotion | null = null,
): IPromotionStack {
    const itemDeals = automatic.filter(isItemDeal);
    const orderDeals = automatic.filterNot(isItemDeal);
    const codes = code === null ? List<Promotion>() : List([code]);
    const rewards = freeDish === null ? List<Promotion>() : List([freeDish]);
    const ordered = rewards.concat(itemDeals, orderDeals, codes);
    const foodTotals = prices.parts.map((part) => part.foodTotal);
    const partsLeft = List(foodTotals);
    const start: IPromotionStack = {
        discounts: List(),
        partsLeft,
        foodLeft: sumMoney(partsLeft),
        baseLeft: prices.deliveryBase,
        deliveryLeft: toMoney(prices.deliveryBase + prices.deliverySurcharges),
    };
    return ordered.reduce((stack, promotion) => applied(stack, promotion, prices.parts), start);
}
