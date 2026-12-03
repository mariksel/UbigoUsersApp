import type { BrandedId } from './branded-id';
import { toBrandedId } from './branded-id';

/** An order. */
export type OrderId = BrandedId<'OrderId'>;
/** Marks text as an order's ID, which must be well formed. */
export const toOrderId = (value: string): OrderId => toBrandedId('OrderId', value);
