import type { BrandedId } from '../system/ids/branded-id';
import { toBrandedId } from '../system/ids/branded-id';

/** A sold-out prompt on an order. */
export type SoldOutPromptId = BrandedId<'SoldOutPromptId'>;
/** Marks text as a sold-out prompt's ID, which must be well formed. */
export const toSoldOutPromptId = (value: string): SoldOutPromptId =>
    toBrandedId('SoldOutPromptId', value);
