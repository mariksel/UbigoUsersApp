import type { BrandedId } from '../system/ids/branded-id';
import { toBrandedId } from '../system/ids/branded-id';

/** A card the customer saved, as the payment provider knows it. */
export type CardId = BrandedId<'CardId'>;
/** Marks text as a saved card's ID, which must be well formed. */
export const toCardId = (value: string): CardId => toBrandedId('CardId', value);
