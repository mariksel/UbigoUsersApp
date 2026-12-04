import type { BrandedId } from '../system/ids/branded-id';
import { toBrandedId } from '../system/ids/branded-id';

/** One of Ubigo's warehouses (FND-97). */
export type WarehouseId = BrandedId<'WarehouseId'>;
/** Marks text as a warehouse's ID, which must be well formed. */
export const toWarehouseId = (value: string): WarehouseId => toBrandedId('WarehouseId', value);
