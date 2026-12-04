import type { List } from 'immutable';

import type { MenuItemId } from '../restaurants/menu-item-id';
import { sumMoney } from '../system/money/money';
import type { Money } from '../system/money/numbers';
import { toMoney } from '../system/money/numbers';
import type { PromotionBenefit } from './promotion-benefit';
import { BenefitKind } from './promotion-benefit';
import type { IPromotionPlace } from './promotion-order';
import type { IPromotionDiscount } from './promotion-stack';
import { isItemDeal } from './promotion-stack';

/** One line of an order, as an item-level deal's discount is shared over it. */
export interface IShareLine {
    /** The menu item on it. */
    readonly menuItemId: MenuItemId;
    /** Its price before promotions. */
    readonly price: Money;
}

/** One part of an order, as item-level deals are shared over its lines. */
export interface ISharePart {
    /** Where it is from, which a deal's scope reads. */
    readonly place: IPromotionPlace;
    /** Its lines, in order. */
    readonly lines: readonly IShareLine[];
}

/** Where a line is: its part's place in the order, and its own in the part. */
interface ILineAt {
    readonly part: number;
    readonly line: number;
    readonly price: Money;
}

/** Whether a deal's benefit covers a line's dish: any, unless it names its dishes or dish. */
function isLineNamed(benefit: PromotionBenefit, menuItemId: MenuItemId): boolean {
    if (benefit.kind === BenefitKind.PercentOffDishes) {
        return benefit.menuItemIds.has(menuItemId);
    }
    return benefit.kind !== BenefitKind.FreeDish || benefit.menuItemId === menuItemId;
}

/** The lines a deal covers: those of the parts in its scope, only its dishes if it names any. */
function coveredLines(discount: IPromotionDiscount, parts: readonly ISharePart[]): ILineAt[] {
    const { promotion } = discount;
    const { benefit } = promotion;
    return parts.flatMap((part, partIndex) => {
        if (!promotion.scope.includes(part.place)) {
            return [];
        }
        return part.lines.flatMap((line, lineIndex) => {
            const isNamed = isLineNamed(benefit, line.menuItemId);
            return isNamed ? [{ part: partIndex, line: lineIndex, price: line.price }] : [];
        });
    });
}

/** What one deal takes off one line. */
interface ILineShare {
    readonly part: number;
    readonly line: number;
    readonly amount: Money;
}

/**
 * Shares a deal's amount over the lines it covers, in proportion to their prices, each rounded
 * down to the lek and what is left over going to the last of them.
 */
function sharesOf(amount: Money, covered: readonly ILineAt[]): readonly ILineShare[] {
    const prices = covered.map((line) => line.price);
    const total = sumMoney(prices);
    if (total === 0) {
        return [];
    }
    const shareOf = (line: ILineAt): number => Math.floor((amount * line.price) / total);
    const given = covered.reduce((sum, line) => sum + shareOf(line), 0);
    const last = covered.length - 1;
    return covered.map((line, index) => {
        const share = shareOf(line);
        const rounded = index === last ? share + amount - given : share;
        return { part: line.part, line: line.line, amount: toMoney(rounded) };
    });
}

/**
 * What the item-level deals of an order (combos, percentages off certain dishes, a free dish
 * from a stamp card) take off each of its lines, by part and line, never more than a line's price
 * (FND-100, U189, U201): the line's price after the promotions on it is its price less this. Each
 * deal's discount, as the stack applied it, is shared over the lines it covers in proportion to
 * their prices: a percentage off certain dishes over those dishes' lines, a free dish over its
 * dish's lines, any other item-level deal over every line of the parts in its scope. Order-level
 * deals and codes come off the order, not its lines.
 */
export function itemDealShares(
    parts: readonly ISharePart[],
    discounts: List<IPromotionDiscount>,
): readonly (readonly Money[])[] {
    const deals = discounts.filter((discount) => isItemDeal(discount.promotion));
    const shares = deals.toArray().flatMap((discount) => {
        const covered = coveredLines(discount, parts);
        return sharesOf(discount.amount, covered);
    });
    return parts.map((part, partIndex) =>
        part.lines.map((line, lineIndex) => {
            const onLine = shares.filter(
                (share) => share.part === partIndex && share.line === lineIndex,
            );
            const amounts = onLine.map((share) => share.amount);
            const onLineTotal = sumMoney(amounts);
            const most = Math.min(onLineTotal, line.price);
            return toMoney(most);
        }),
    );
}
