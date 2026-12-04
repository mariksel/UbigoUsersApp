import type { BrandedId } from '../system/ids/branded-id';
import { toBrandedId } from '../system/ids/branded-id';

/** A promotion: a deal, a campaign, a promo code or a loyalty stamp card (FND-65). */
export type PromotionId = BrandedId<'PromotionId'>;
/** Marks text as a promotion's ID, which must be well formed. */
export const toPromotionId = (value: string): PromotionId => toBrandedId('PromotionId', value);
