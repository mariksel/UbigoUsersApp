import type { List } from 'immutable';

import type { FieldsOf } from '../../system/classes/fields-of';
import { addMoney, NO_MONEY, sumMoney } from '../../system/money/money';
import type { Money } from '../../system/money/numbers';
import { toMoney } from '../../system/money/numbers';
import type { DeliveryFee } from './delivery-fee';
import { PromotionTarget } from '../../promotions/promotion-target';
import type { IPriceDiscount } from './price-discount';

/**
 * Every part of an order's price, as the quote, checkout and the receipt summary show them
 * (REQ-CHK-3, FND-92): the food total, the delivery fee with its surcharges, the service fee
 * (FND-81), each promotion's discount (FND-70), the tip for the driver (FND-80), the credits used
 * (FND-67), and what is left to pay by card or in cash.
 */
export class PriceParts {
    /**
     * Price parts from their fields. A discount must take something off, no more than its part;
     * at most one may come from a promo code (FND-70); and the credits may not pass the total.
     */
    static create(fields: FieldsOf<PriceParts>): PriceParts {
        const parts = new PriceParts(
            fields.foodTotal,
            fields.deliveryFee,
            fields.serviceFee,
            fields.discounts,
            fields.tip,
            fields.creditsUsed,
        );
        const codes = fields.discounts.filter((discount) => discount.promoCode !== null);
        const isValid =
            fields.discounts.every((discount) => discount.amount > NO_MONEY) &&
            parts.discountsOn(PromotionTarget.Food) <= fields.foodTotal &&
            parts.discountsOn(PromotionTarget.DeliveryFee) <= fields.deliveryFee.charged() &&
            codes.size < 2 &&
            fields.creditsUsed <= parts.total();
        if (!isValid) {
            throw new RangeError('Price parts need discounts and credits within their parts.');
        }
        return parts;
    }

    declare private readonly brand: never;

    private constructor(
        /** The items at their prices, options included, before any discount. */
        readonly foodTotal: Money,
        /** The delivery fee, with its base and surcharges, before any discount. */
        readonly deliveryFee: DeliveryFee,
        /** The service fee (FND-81); none for pickup (FND-100). */
        readonly serviceFee: Money,
        /** Each promotion's discount, automatic ones and at most one promo code (FND-70). */
        readonly discounts: List<IPriceDiscount>,
        /** The tip chosen at checkout, all of it for the driver (FND-80). */
        readonly tip: Money,
        /** The credits the customer chose to use (FND-67). */
        readonly creditsUsed: Money,
    ) {
        Object.freeze(this);
    }

    /** The discounts that come off one price part, together. */
    discountsOn(target: PromotionTarget): Money {
        const amounts = this.discounts
            .filter((discount) => discount.target === target)
            .map((discount) => discount.amount);
        return sumMoney(amounts);
    }

    /** The food total after promotions: what the service fee and percentage tips are of. */
    foodAfterPromotions(): Money {
        const discounts = this.discountsOn(PromotionTarget.Food);
        return toMoney(this.foodTotal - discounts);
    }

    /** What delivery costs after promotions: the fee and surcharges, less their discounts. */
    deliveryAfterPromotions(): Money {
        const discounts = this.discountsOn(PromotionTarget.DeliveryFee);
        return toMoney(this.deliveryFee.charged() - discounts);
    }

    /** The order's total before credits: food, delivery, service fee and tip, after promotions. */
    total(): Money {
        const food = this.foodAfterPromotions();
        const delivery = this.deliveryAfterPromotions();
        const fees = addMoney(food, delivery);
        const withService = addMoney(fees, this.serviceFee);
        return addMoney(withService, this.tip);
    }

    /** What is left to pay by card or in cash after the credits; nothing when they cover it. */
    toPay(): Money {
        const total = this.total();
        return toMoney(total - this.creditsUsed);
    }

    /** The same parts with another amount of credits, which may not pass the total. */
    withCredits(creditsUsed: Money): PriceParts {
        return PriceParts.create({ ...this.fields(), creditsUsed });
    }

    private fields(): FieldsOf<PriceParts> {
        return {
            foodTotal: this.foodTotal,
            deliveryFee: this.deliveryFee,
            serviceFee: this.serviceFee,
            discounts: this.discounts,
            tip: this.tip,
            creditsUsed: this.creditsUsed,
        };
    }
}
