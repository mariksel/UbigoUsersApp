import type { BrandedId } from '../system/ids/branded-id';
import { toBrandedId } from '../system/ids/branded-id';

/** An item on a restaurant's menu. */
export type MenuItemId = BrandedId<'MenuItemId'>;
/** Marks text as a menu item's ID, which must be well formed. */
export const toMenuItemId = (value: string): MenuItemId => toBrandedId('MenuItemId', value);
