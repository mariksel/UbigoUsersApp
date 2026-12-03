import type { BrandedId } from '../system/ids/branded-id';
import { toBrandedId } from '../system/ids/branded-id';

/** One option of an item, such as Medium · 30 cm. */
export type OptionId = BrandedId<'OptionId'>;
/** Marks text as an option's ID, which must be well formed. */
export const toOptionId = (value: string): OptionId => toBrandedId('OptionId', value);
