import { List, Set } from 'immutable';
import { describe, expect, it } from 'vitest';

import { Cuisine } from '../restaurants/cuisine';
import { toMenuItemId } from '../restaurants/menu-item-id';
import { City } from '../system/albania/city';
import { toCount } from '../system/math/math';
import { toRestaurantId } from '../system/ids/restaurant-id';
import type { Money } from '../system/money/numbers';
import { toMoney } from '../system/money/numbers';
import type { ISharePart } from './item-deal-shares';
import { itemDealShares } from './item-deal-shares';
import { toPromotionPercent } from './numbers';
import type { Promotion } from './promotion';
import { BenefitKind } from './promotion-benefit';
import { PromotionKind } from './promotion-kind';
import { PromotionScope } from './promotion-scope';
import type { IPromotionDiscount } from './promotion-stack';
import { PromotionTarget } from './promotion-target';
import { testDeal } from './promotions.testing';

const PIZZA = toMenuItemId('vesa-margherita');
const SALAD = toMenuItemId('vesa-salad');
const BURGER = toMenuItemId('kodra-burger');
const VESA = toRestaurantId('pizzeria-vesa');
const KODRA = toRestaurantId('kodra-burger-co');

const partAt = (restaurantId: typeof VESA, lines: ISharePart['lines']): ISharePart => ({
    place: { restaurantId, foodCategory: Cuisine.Pizza, city: City.Tirana },
    lines,
});

const VESA_PART = partAt(VESA, [
    { menuItemId: PIZZA, price: toMoney(600) },
    { menuItemId: SALAD, price: toMoney(300) },
]);
const KODRA_PART = partAt(KODRA, [{ menuItemId: BURGER, price: toMoney(500) }]);

const COMBO = testDeal({
    kind: PromotionKind.Combo,
    scope: PromotionScope.create({ restaurants: Set.of(VESA), categories: null, cities: null }),
});
const PIZZA_HALF_OFF = testDeal({
    benefit: {
        kind: BenefitKind.PercentOffDishes,
        menuItemIds: Set.of(PIZZA),
        percent: toPromotionPercent(50),
    },
});
const ORDER_DEAL = testDeal();
const FREE_PIZZA = testDeal({
    kind: PromotionKind.LoyaltyStamps,
    scope: PromotionScope.create({ restaurants: Set.of(VESA), categories: null, cities: null }),
    stampsNeeded: toCount(5),
    benefit: { kind: BenefitKind.FreeDish, menuItemId: PIZZA },
});

const discount = (promotion: Promotion, amount: number): IPromotionDiscount => ({
    promotion,
    target: PromotionTarget.Food,
    amount: toMoney(amount),
});

/** The discounts of some promotions, each by how much it took off. */
function discountsOf(...taken: [Promotion, number][]): List<IPromotionDiscount> {
    const discounts = taken.map(([promotion, amount]) => discount(promotion, amount));
    return List(discounts);
}

const lek = (...amounts: number[]): Money[] => amounts.map(toMoney);

describe("what item-level deals take off an order's lines (U201)", () => {
    it("shares a combo over its restaurant's lines by their prices, the rest to the last", () => {
        const discounts = discountsOf([COMBO, 100]);

        const shares = itemDealShares([VESA_PART, KODRA_PART], discounts);

        expect(shares).toEqual([lek(66, 34), lek(0)]);
    });

    it('puts a percentage off certain dishes on those dishes only', () => {
        const discounts = discountsOf([PIZZA_HALF_OFF, 300]);

        const shares = itemDealShares([VESA_PART, KODRA_PART], discounts);

        expect(shares).toEqual([lek(300, 0), lek(0)]);
    });

    it('leaves order-level deals off the lines', () => {
        const discounts = discountsOf([ORDER_DEAL, 100]);

        const shares = itemDealShares([VESA_PART], discounts);

        expect(shares).toEqual([lek(0, 0)]);
    });

    it('never takes more off a line than its price, nor shares over lines of no price', () => {
        const free = partAt(VESA, [{ menuItemId: PIZZA, price: toMoney(0) }]);
        const discounts = discountsOf([COMBO, 100], [PIZZA_HALF_OFF, 600]);
        const pizzaOnly = partAt(VESA, [VESA_PART.lines[0]!]);

        const shares = itemDealShares([free, pizzaOnly], discounts);

        expect(shares).toEqual([lek(0), lek(600)]);
    });

    it('puts nothing on lines of no price', () => {
        const free = partAt(VESA, [{ menuItemId: SALAD, price: toMoney(0) }]);
        const discounts = discountsOf([COMBO, 100]);

        const shares = itemDealShares([free], discounts);

        expect(shares).toEqual([lek(0)]);
    });

    it("puts a stamp card's free dish on its dish's lines only (U189)", () => {
        const discounts = discountsOf([FREE_PIZZA, 600]);

        const shares = itemDealShares([VESA_PART, KODRA_PART], discounts);

        expect(shares).toEqual([lek(600, 0), lek(0)]);
    });

    it('adds up the deals on a line', () => {
        const discounts = discountsOf([PIZZA_HALF_OFF, 300], [COMBO, 90]);

        const shares = itemDealShares([VESA_PART], discounts);

        expect(shares).toEqual([lek(360, 30)]);
    });
});
