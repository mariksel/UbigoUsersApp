import type { BrandedId } from '../system/ids/branded-id';
import { toBrandedId } from '../system/ids/branded-id';

/** A gift card someone bought. */
export type GiftCardId = BrandedId<'GiftCardId'>;
/** Marks text as a gift card's ID, which must be well formed. */
export const toGiftCardId = (value: string): GiftCardId => toBrandedId('GiftCardId', value);
