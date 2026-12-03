import type { BrandedId } from '../system/ids/branded-id';
import { toBrandedId } from '../system/ids/branded-id';

/** A group of an item's options, such as Size. */
export type OptionGroupId = BrandedId<'OptionGroupId'>;
/** Marks text as an option group's ID, which must be well formed. */
export const toOptionGroupId = (value: string): OptionGroupId =>
    toBrandedId('OptionGroupId', value);
