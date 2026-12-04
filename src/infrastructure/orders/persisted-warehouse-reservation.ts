import { OrderedMap } from 'immutable';

import type { MenuItemId } from '../../domain/restaurants/menu-item-id';
import { toMenuItemId } from '../../domain/restaurants/menu-item-id';
import type { WarehouseId } from '../../domain/restaurants/warehouse-id';
import { toWarehouseId } from '../../domain/restaurants/warehouse-id';
import type { OrderId } from '../../domain/system/ids/order-id';
import { toOrderId } from '../../domain/system/ids/order-id';
import type { Count } from '../../domain/system/math/math';
import { toCount } from '../../domain/system/math/math';
import type { Instant } from '../../domain/system/time/instant';
import type { IPersistedRecord } from '../system/fake-backend/store-definition';
import { isStoredObject, isWholeFrom } from '../system/fake-backend/stored-object';
import { fromIsoTime, isIsoTime, toIsoTime } from '../system/time/iso-time';

/** The schema version this release writes warehouse reservations at. */
export const WAREHOUSE_RESERVATIONS_SCHEMA_VERSION = 1;

/** How many of one Ubigo product an order reserved, as its record stores it. */
export interface IPersistedReservedProduct {
    /** The Ubigo product. */
    readonly productId: string;
    /** How many, at least one. */
    readonly quantity: number;
}

/**
 * The Ubigo products an order reserved in a warehouse when it was placed, as the fake backend
 * stores them in the `warehouse-reservations` store, keyed by order ID (FND-100, U197).
 */
export interface IPersistedWarehouseReservation extends IPersistedRecord {
    /** The order, which is the record's key. */
    readonly orderId: string;
    /** The warehouse that serves it. */
    readonly warehouseId: string;
    /** What it reserved, in the order's order. */
    readonly products: readonly IPersistedReservedProduct[];
    /** When the products went back to the warehouse, as ISO-8601 UTC, or null. */
    readonly releasedAt: string | null;
}

/** An order's reservation in a warehouse, as the Orders fake reads it. */
export interface IWarehouseReservation {
    /** The order. */
    readonly orderId: OrderId;
    /** The warehouse that serves it (FND-97). */
    readonly warehouseId: WarehouseId;
    /** What it reserved there. */
    readonly products: OrderedMap<MenuItemId, Count>;
    /** When the products went back, as the order did not go ahead (U197), or null. */
    readonly releasedAt: Instant | null;
}

const isProduct = (value: unknown): boolean =>
    isStoredObject(value) &&
    typeof value['productId'] === 'string' &&
    isWholeFrom(value['quantity'], 1);

/** Whether a stored value is a warehouse reservation of this release's schema version. */
export function isPersistedWarehouseReservation(
    value: unknown,
): value is IPersistedWarehouseReservation {
    if (!isStoredObject(value)) {
        return false;
    }
    const { products, releasedAt } = value;
    return (
        value['schemaVersion'] === WAREHOUSE_RESERVATIONS_SCHEMA_VERSION &&
        typeof value['orderId'] === 'string' &&
        typeof value['warehouseId'] === 'string' &&
        Array.isArray(products) &&
        products.every(isProduct) &&
        (releasedAt === null || isIsoTime(releasedAt))
    );
}

/** A reservation as it is stored. */
export function persistedWarehouseReservation(
    reservation: IWarehouseReservation,
): IPersistedWarehouseReservation {
    const products = reservation.products
        .map((quantity, productId) => ({ productId, quantity }))
        .valueSeq()
        .toArray();
    const { releasedAt } = reservation;
    return {
        schemaVersion: WAREHOUSE_RESERVATIONS_SCHEMA_VERSION,
        orderId: reservation.orderId,
        warehouseId: reservation.warehouseId,
        products,
        releasedAt: releasedAt === null ? null : toIsoTime(releasedAt),
    };
}

/** A stored reservation as the Orders fake reads it. */
export function warehouseReservationOf(
    record: IPersistedWarehouseReservation,
): IWarehouseReservation {
    const entries = record.products.map(({ productId, quantity }): [MenuItemId, Count] => {
        const id = toMenuItemId(productId);
        const count = toCount(quantity);
        return [id, count];
    });
    const { releasedAt } = record;
    return Object.freeze({
        orderId: toOrderId(record.orderId),
        warehouseId: toWarehouseId(record.warehouseId),
        products: OrderedMap(entries),
        releasedAt: releasedAt === null ? null : fromIsoTime(releasedAt),
    });
}
