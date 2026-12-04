import type { BrandedId } from '../system/ids/branded-id';
import { toBrandedId } from '../system/ids/branded-id';

/** A public review on a restaurant's page (FND-85). */
export type ReviewId = BrandedId<'ReviewId'>;
/** Marks text as a review's ID, which must be well formed. */
export const toReviewId = (value: string): ReviewId => toBrandedId('ReviewId', value);
