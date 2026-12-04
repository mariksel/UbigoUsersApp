import type { PromotionId } from '../../promotions/promotion-id';
import type { PromotionTarget } from '../../promotions/promotion-target';
import type { Money } from '../../system/money/numbers';

/**
 * One promotion's discount on an order, as the quote and the receipt list it (FND-65, FND-70):
 * an automatic promotion, or the one promo code the order may carry.
 */
export interface IPriceDiscount {
    /** The promotion. */
    readonly promotionId: PromotionId;
    /** The promotion's name, as the customer sees it. */
    readonly name: string;
    /** The promo code it came from, as typed at checkout, or null for an automatic promotion. */
    readonly promoCode: string | null;
    /** The price part it comes off. */
    readonly target: PromotionTarget;
    /** How much it takes off, more than nothing. */
    readonly amount: Money;
}
