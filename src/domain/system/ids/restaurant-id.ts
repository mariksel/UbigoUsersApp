import type { BrandedId } from './branded-id';
import { toBrandedId } from './branded-id';

/** A restaurant. */
export type RestaurantId = BrandedId<'RestaurantId'>;
/** Marks text as a restaurant's ID, which must be well formed. */
export const toRestaurantId = (value: string): RestaurantId => toBrandedId('RestaurantId', value);
