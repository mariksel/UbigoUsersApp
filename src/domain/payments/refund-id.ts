import type { BrandedId } from '../system/ids/branded-id';
import { toBrandedId } from '../system/ids/branded-id';

/** A refund of some or all of a card payment, back to its card. */
export type RefundId = BrandedId<'RefundId'>;
/** Marks text as a refund's ID, which must be well formed. */
export const toRefundId = (value: string): RefundId => toBrandedId('RefundId', value);
