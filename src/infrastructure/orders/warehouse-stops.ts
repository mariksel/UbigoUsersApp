import { OrderedMap } from 'immutable';

import type { IDeliveryPartRequest } from '../../application-core/orders/delivery-request';
import type { Address } from '../../domain/addresses/address';
import { OrderFailure } from '../../domain/orders/order-failure';
import type { MenuItemId } from '../../domain/restaurants/menu-item-id';
import type { Warehouse } from '../../domain/restaurants/warehouse';
import type { WarehouseId } from '../../domain/restaurants/warehouse-id';
import type { OrderId } from '../../domain/system/ids/order-id';
import type { Count } from '../../domain/system/math/math';
import { toCount } from '../../domain/system/math/math';
import type { GeoPoint } from '../../domain/system/places/geo-point';
import type { Result } from '../../domain/system/results/result';
import { fail, succeed } from '../../domain/system/results/result';
import type { Instant } from '../../domain/system/time/instant';
import type { FakeWarehouses } from '../restaurants/fake-warehouses';
import type { ISampleRestaurant } from '../restaurants/sample-restaurants';
import { sampleRestaurant } from '../restaurants/sample-restaurants';
import { UBIGO_STORE_ID, ubigoStoreAt } from '../restaurants/ubigo-store';
import type { FakeStore } from '../system/fake-backend/fake-store';
import type { IndexedDbFakeBackendData } from '../system/fake-backend/indexed-db-fake-backend-data';
import { StorageDatabase } from '../system/fake-backend/storage-database';
import type { IStoreDefinition } from '../system/fake-backend/store-definition';
import type {
    IPersistedWarehouseReservation,
    IWarehouseReservation,
} from './persisted-warehouse-reservation';
import {
    isPersistedWarehouseReservation,
    persistedWarehouseReservation,
    WAREHOUSE_RESERVATIONS_SCHEMA_VERSION,
    warehouseReservationOf,
} from './persisted-warehouse-reservation';
import type { SampleLookup } from './sample-lookup';

/**
 * The fake backend's `warehouse-reservations` store: the Ubigo products each order reserved in a
 * warehouse when it was placed, keyed by order ID, and whether they went back. It starts empty.
 */
export const WAREHOUSE_RESERVATIONS_STORE: IStoreDefinition<IPersistedWarehouseReservation> =
    Object.freeze({
        database: StorageDatabase.FakeBackend,
        name: 'warehouse-reservations',
        schemaVersion: WAREHOUSE_RESERVATIONS_SCHEMA_VERSION,
        seedVersion: 1,
        keyOf: (record: IPersistedWarehouseReservation): string => record.orderId,
        seed: (): readonly IPersistedWarehouseReservation[] => [],
        migrations: [],
        isRecord: isPersistedWarehouseReservation,
    });

/** The Ubigo products an order is to reserve, and the warehouse that serves them. */
export interface IWarehouseStop {
    /** The warehouse nearest the route that holds them all (FND-97, U204). */
    readonly warehouseId: WarehouseId;
    /** Each product and how many, in the order's order. */
    readonly products: OrderedMap<MenuItemId, Count>;
}

/** How an order's restaurants and shops are found when it is placed, and what it reserves. */
export interface IWarehousePlacing {
    /** Its restaurants and shops, Ubigo's store at the warehouse serving it. */
    readonly samples: SampleLookup;
    /** What it reserves in a warehouse, or null when it has no Ubigo products. */
    readonly stop: IWarehouseStop | null;
}

/** Why an order's Ubigo products cannot be served: no warehouse in range holds them all. */
export type WarehouseStopFailure = typeof OrderFailure.OutOfStock;

/** Restaurants and shops as the sample data holds them, for an order with no Ubigo products. */
const NO_STOP: IWarehousePlacing = Object.freeze({ samples: sampleRestaurant, stop: null });

/** The samples of an order whose Ubigo products a warehouse serves. */
function samplesServedFrom(warehouse: Warehouse): SampleLookup {
    const store = ubigoStoreAt(warehouse);
    return (restaurantId) =>
        restaurantId === UBIGO_STORE_ID ? store : sampleRestaurant(restaurantId);
}

const NONE = toCount(0);
const NO_PRODUCTS = OrderedMap<MenuItemId, Count>();

/** Each Ubigo product an order's parts ask for, and how many in all. */
function productsOf(parts: readonly IDeliveryPartRequest[]): OrderedMap<MenuItemId, Count> {
    const items = parts.flatMap((part) => part.items);
    return items.reduce((products, item) => {
        const counted = products.get(item.menuItemId) ?? NONE;
        const total = toCount(counted + item.quantity);
        return products.set(item.menuItemId, total);
    }, NO_PRODUCTS);
}

/** The route's points before the address: the order's other restaurants and shops, in order. */
function restaurantPositionsOf(parts: readonly IDeliveryPartRequest[]): readonly GeoPoint[] {
    const samples = parts.map((part) => sampleRestaurant(part.restaurantId));
    return samples
        .filter((sample): sample is ISampleRestaurant => sample !== undefined)
        .map((sample) => sample.restaurant.position);
}

/**
 * Ubigo's warehouses as the Orders fake places orders with them (FND-97, FND-100, U197, U204).
 * An order's Ubigo products are served from the warehouse nearest the driver's route that holds
 * them all, within range of the address; none in range means they are out of stock. They are
 * reserved from its stock when the order is placed, once for each order, and go back when it does
 * not go ahead. What each order reserved is kept in the `warehouse-reservations` store. It goes
 * away with the fakes.
 */
export class WarehouseStops {
    private readonly store: FakeStore<IPersistedWarehouseReservation>;

    constructor(
        backend: IndexedDbFakeBackendData,
        private readonly warehouses: FakeWarehouses,
    ) {
        this.store = backend.store(WAREHOUSE_RESERVATIONS_STORE);
    }

    /**
     * How an order of these parts to an address is placed: as the sample data holds its
     * restaurants and shops when it has no Ubigo products; otherwise with Ubigo's store at the
     * warehouse that serves them, or refused as out of stock when none in range holds them all.
     */
    async placingFor(
        parts: readonly IDeliveryPartRequest[],
        address: Address,
    ): Promise<Result<IWarehousePlacing, WarehouseStopFailure>> {
        const ubigoParts = parts.filter((part) => part.restaurantId === UBIGO_STORE_ID);
        if (ubigoParts.length === 0) {
            return succeed(NO_STOP);
        }
        const others = parts.filter((part) => part.restaurantId !== UBIGO_STORE_ID);
        const products = productsOf(ubigoParts);
        const { position, city } = address;
        const restaurants = restaurantPositionsOf(others);
        const route = [...restaurants, position];
        const place = { position, city };
        const warehouse = await this.warehouses.servingWarehouse(products, place, route);
        if (warehouse === undefined) {
            return fail(OrderFailure.OutOfStock);
        }
        const samples = samplesServedFrom(warehouse);
        const stop: IWarehouseStop = Object.freeze({ warehouseId: warehouse.id, products });
        const placing: IWarehousePlacing = Object.freeze({ samples, stop });
        return succeed(placing);
    }

    /**
     * Reserves an order's Ubigo products in the warehouse serving it, as it is placed (FND-100);
     * reserving for the same order again reserves nothing more. Refused as out of stock, taking
     * nothing, when the warehouse no longer holds them all.
     */
    async reserve(
        orderId: OrderId,
        stop: IWarehouseStop,
    ): Promise<Result<null, WarehouseStopFailure>> {
        const reserved = await this.store.get(orderId);
        if (reserved !== undefined) {
            return succeed(null);
        }
        const taken = await this.warehouses.reserve(stop.warehouseId, stop.products);
        if (!taken.isOk) {
            return fail(OrderFailure.OutOfStock);
        }
        const reservation: IWarehouseReservation = {
            orderId,
            warehouseId: stop.warehouseId,
            products: stop.products,
            releasedAt: null,
        };
        const record = persistedWarehouseReservation(reservation);
        await this.store.put(record);
        return succeed(null);
    }

    /**
     * How an order placed already finds its restaurants and shops: Ubigo's store at the
     * warehouse it reserved in, or the sample data's when it reserved nothing.
     */
    async samplesOf(orderId: OrderId): Promise<SampleLookup> {
        const record = await this.store.get(orderId);
        const reservation = record === undefined ? undefined : warehouseReservationOf(record);
        const warehouse = this.warehouses
            .warehouses()
            .find(({ id }) => id === reservation?.warehouseId);
        return warehouse === undefined ? sampleRestaurant : samplesServedFrom(warehouse);
    }

    /**
     * Reserves the Ubigo products added to a placed order, as placing reserves them (FND-100,
     * U161): in the warehouse nearest its route that holds them all, within range of its address,
     * its other restaurants and shops as they are. An order adds Ubigo's store once at most, so it
     * reserved nothing before; what this reserves goes back with the order. Refused as out of
     * stock, taking nothing, when no warehouse in range holds them all.
     */
    async reserveAddition(
        orderId: OrderId,
        added: IDeliveryPartRequest,
        others: readonly IDeliveryPartRequest[],
        address: Address,
    ): Promise<Result<null, WarehouseStopFailure>> {
        const parts = [added, ...others];
        const placing = await this.placingFor(parts, address);
        if (!placing.isOk) {
            return placing;
        }
        const { stop } = placing.value;
        return stop === null ? succeed(null) : this.reserve(orderId, stop);
    }

    /**
     * Puts back the Ubigo products reserved for an addition that did not go ahead after all, as
     * when its payment is refused (U161, U197), leaving the order with no reservation.
     */
    async releaseAddition(orderId: OrderId): Promise<void> {
        const record = await this.store.get(orderId);
        if (record === undefined || record.releasedAt !== null) {
            return;
        }
        const reservation = warehouseReservationOf(record);
        await this.warehouses.release(reservation.warehouseId, reservation.products);
        await this.store.delete(orderId);
    }

    /**
     * Puts an order's reserved products back when it does not go ahead (U197): once, however
     * often it is asked; an order that reserved nothing puts nothing back.
     */
    async release(orderId: OrderId, now: Instant): Promise<void> {
        const record = await this.store.get(orderId);
        if (record === undefined || record.releasedAt !== null) {
            return;
        }
        const reservation = warehouseReservationOf(record);
        await this.warehouses.release(reservation.warehouseId, reservation.products);
        const released = persistedWarehouseReservation({ ...reservation, releasedAt: now });
        await this.store.put(released);
    }
}
