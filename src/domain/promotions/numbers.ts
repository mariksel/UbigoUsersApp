import { isWhole } from '../system/math/math';
import { refuse } from '../system/validation/refuse';

/** Promotions' branded numbers, each made only by a creator that checks it. */

const MOST_PERCENT = 100;

/**
 * A promotion's rate, as a whole percentage from 1 to 100, which the promotion sets: a cashback
 * rate (FND-66), or a percentage off the food (FND-100).
 */
export type PromotionPercent = number & { readonly brand: 'PromotionPercent' };

/** A promotion's rate, which must be a whole percentage from 1 to 100. */
export function toPromotionPercent(value: number): PromotionPercent {
    if (!(isWhole(value, 1) && value <= MOST_PERCENT)) {
        return refuse("A promotion's rate", value, `a whole percentage from 1 to ${MOST_PERCENT}`);
    }
    return value as PromotionPercent;
}

/** The text of a promo code as the backend matches it: trimmed, in capitals. */
export type PromoCodeText = string & { readonly brand: 'PromoCodeText' };

/** A promo code as typed, matched without regard to spaces around it or to case. */
export const toPromoCodeText = (typed: string): PromoCodeText =>
    typed.trim().toUpperCase() as PromoCodeText;
