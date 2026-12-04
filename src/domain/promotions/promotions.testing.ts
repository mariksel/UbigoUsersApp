import { Set } from 'immutable';

import { toCustomerId } from '../account/customer-id';
import { Cuisine } from '../restaurants/cuisine';
import { City } from '../system/albania/city';
import type { FieldsOf } from '../system/classes/fields-of';
import { toRestaurantId } from '../system/ids/restaurant-id';
import { toMoney } from '../system/money/numbers';
import { Instant } from '../system/time/instant';
import { toPromoCodeText } from './numbers';
import type { IPromoCodeTerms } from './promo-code-terms';
import { CodeAudience } from './promo-code-terms';
import { Promotion } from './promotion';
import { BenefitKind } from './promotion-benefit';
import { toPromotionId } from './promotion-id';
import { PromotionKind } from './promotion-kind';
import type { IPromotionOrder } from './promotion-order';
import { PromotionScope } from './promotion-scope';
import { PromotionTarget } from './promotion-target';

const NOW_EPOCH_MILLISECONDS = 1_796_299_200_000;
const FOOD_TOTAL_LEK = 1000;
const DEAL_LEK = 100;

/** 2026-12-03 12:00 UTC, 13:00 in Tirana. */
export const TEST_NOW = Instant.ofEpochMilliseconds(NOW_EPOCH_MILLISECONDS);

/** The customer who orders in the tests. */
export const TEST_CUSTOMER = toCustomerId('customer-1');

/** A restaurant the tests order from. */
export const TEST_RESTAURANT = toRestaurantId('pizzeria-vesa');

/** An order of 1,000 ALL of food from a pizza restaurant in Tirana, by a customer not new. */
export const TEST_ORDER: IPromotionOrder = Object.freeze({
    restaurantId: TEST_RESTAURANT,
    foodCategory: Cuisine.Pizza,
    city: City.Tirana,
    foodTotal: toMoney(FOOD_TOTAL_LEK),
    isMember: false,
    isNewCustomer: false,
});

/** An automatic deal of 100 ALL off the food, running everywhere at any time, with changes. */
export function testDeal(changes: Partial<FieldsOf<Promotion>> = {}): Promotion {
    return Promotion.create({
        id: toPromotionId('deal-1'),
        kind: PromotionKind.RestaurantDeal,
        title: '100 ALL off',
        startsAt: null,
        endsAt: null,
        timeOfDay: null,
        scope: PromotionScope.everywhere,
        isMemberOnly: false,
        minimumFoodTotal: null,
        benefit: {
            kind: BenefitKind.AmountOff,
            target: PromotionTarget.Food,
            amount: toMoney(DEAL_LEK),
        },
        code: null,
        stampsNeeded: null,
        ...changes,
    });
}

/** A promo code's terms: no limits, for everyone, with changes. */
export function testTerms(changes: Partial<IPromoCodeTerms> = {}): IPromoCodeTerms {
    return {
        text: toPromoCodeText('save100'),
        totalUses: null,
        usesPerCustomer: null,
        audience: CodeAudience.Everyone,
        sentTo: Set(),
        ...changes,
    };
}

/** A promo code SAVE100 for 100 ALL off the food, with changes to it and its terms. */
export function testCode(
    changes: Partial<FieldsOf<Promotion>> = {},
    terms: Partial<IPromoCodeTerms> = {},
): Promotion {
    const code = testTerms(terms);
    return testDeal({
        id: toPromotionId('code-1'),
        kind: PromotionKind.PromoCode,
        title: 'SAVE100',
        code,
        ...changes,
    });
}
