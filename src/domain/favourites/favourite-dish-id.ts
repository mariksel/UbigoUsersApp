import type { BrandedId } from '../system/ids/branded-id';
import { toBrandedId } from '../system/ids/branded-id';

/**
 * A dish as Favourites names it: the ID of the menu item, which is unique within its
 * restaurant's menu. Favourites does not use Restaurants, so Restaurants gives its items' IDs as
 * this.
 */
export type FavouriteDishId = BrandedId<'FavouriteDishId'>;
/** Marks text as a favourite dish's ID, which must be well formed. */
export const toFavouriteDishId = (value: string): FavouriteDishId =>
    toBrandedId('FavouriteDishId', value);
