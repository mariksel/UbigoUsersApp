import type { BrandedId } from '../system/ids/branded-id';
import { toBrandedId } from '../system/ids/branded-id';

/** A group order: the shared cart a host started (FND-75). */
export type GroupOrderId = BrandedId<'GroupOrderId'>;
/** Marks text as a group order's ID, which must be well formed. */
export const toGroupOrderId = (value: string): GroupOrderId => toBrandedId('GroupOrderId', value);
