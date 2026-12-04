import type { BrandedId } from '../system/ids/branded-id';
import { toBrandedId } from '../system/ids/branded-id';

/** A free-dish reward a customer earned with a stamp card (FND-100, U189). */
export type StampRewardId = BrandedId<'StampRewardId'>;
/** Marks text as a stamp reward's ID, which must be well formed. */
export const toStampRewardId = (value: string): StampRewardId =>
    toBrandedId('StampRewardId', value);
