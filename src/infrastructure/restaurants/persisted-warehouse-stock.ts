import type { IPersistedRecord } from '../system/fake-backend/store-definition';
import { isStoredObject, isWholeFrom } from '../system/fake-backend/stored-object';

/** The schema version this release writes warehouse stock at. */
export const WAREHOUSE_STOCK_SCHEMA_VERSION = 1;

/** How many of one product a warehouse has, as its stock record stores it. */
export interface IPersistedProductQuantity {
    /** The Ubigo product. */
    readonly productId: string;
    /** How many the warehouse has, from 0. */
    readonly quantity: number;
}

/**
 * One warehouse's stock as the fake backend stores it, in the `warehouse-stock` store: how many
 * of each Ubigo product it has, in order (docs/design/integrations/fake-backend.md).
 */
export interface IPersistedWarehouseStock extends IPersistedRecord {
    /** The warehouse, which is the record's key. */
    readonly warehouseId: string;
    /** How many of each product it has; a product left out has none. */
    readonly quantities: readonly IPersistedProductQuantity[];
}

/** Whether a stored value is one product's quantity. */
const isQuantity = (value: unknown): boolean =>
    isStoredObject(value) &&
    typeof value['productId'] === 'string' &&
    isWholeFrom(value['quantity'], 0);

/** Whether a stored value is a warehouse's stock of this release's schema version. */
export function isPersistedWarehouseStock(value: unknown): value is IPersistedWarehouseStock {
    if (!isStoredObject(value)) {
        return false;
    }
    const quantities = value['quantities'];
    return (
        value['schemaVersion'] === WAREHOUSE_STOCK_SCHEMA_VERSION &&
        typeof value['warehouseId'] === 'string' &&
        Array.isArray(quantities) &&
        quantities.every(isQuantity)
    );
}
