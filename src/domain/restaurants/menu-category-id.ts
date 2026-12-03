import type { BrandedId } from '../system/ids/branded-id';
import { toBrandedId } from '../system/ids/branded-id';

/** A category of a restaurant's menu, such as Pizzas. */
export type MenuCategoryId = BrandedId<'MenuCategoryId'>;
/** Marks text as a menu category's ID, which must be well formed. */
export const toMenuCategoryId = (value: string): MenuCategoryId =>
    toBrandedId('MenuCategoryId', value);
