import { OrderedMap } from 'immutable';

import type { IDeliveryPlace } from '../../application-core/restaurants/delivery-place';
import type { MenuItemId } from '../../domain/restaurants/menu-item-id';
import { toMenuItemId } from '../../domain/restaurants/menu-item-id';
import type { Warehouse } from '../../domain/restaurants/warehouse';
import type { WarehouseId } from '../../domain/restaurants/warehouse-id';
import { toWarehouseId } from '../../domain/restaurants/warehouse-id';
import { WarehouseStock } from '../../domain/restaurants/warehouse-stock';
import type { Count } from '../../domain/system/math/math';
import { toCount } from '../../domain/system/math/math';
import type { GeoPoint } from '../../domain/system/places/geo-point';
import type { Result } from '../../domain/system/results/result';
import { fail, succeed } from '../../domain/system/results/result';
import type { FakeStore } from '../system/fake-backend/fake-store';
import type { IndexedDbFakeBackendData } from '../system/fake-backend/indexed-db-fake-backend-data';
import { StorageDatabase } from '../system/fake-backend/storage-database';
import type { IStoreDefinition } from '../system/fake-backend/store-definition';
import type { IPersistedWarehouseStock } from './persisted-warehouse-stock';
import {
    isPersistedWarehouseStock,
    WAREHOUSE_STOCK_SCHEMA_VERSION,
} from './persisted-warehouse-stock';
import type { ISampleRestaurant } from './sample-restaurants';
import {
    SAMPLE_STOCK,
    SAMPLE_WAREHOUSES,
    stockedMenu,
    UBIGO_PRODUCTS_MENU,
    ubigoStoreAt,
} from './ubigo-store';
import { WarehouseControlFailure } from './warehouse-control-failure';
import { WarehouseReservationFailure } from './warehouse-reservation-failure';
import { isInRange, nearestToRoute } from './warehouse-rules';

/** A warehouse's stock as it is stored. */
function toPersisted(stock: WarehouseStock): IPersistedWarehouseStock {
    const quantities = stock.quantities
        .map((quantity, productId) => ({ productId, quantity }))
        .valueSeq()
        .toArray();
    return {
        schemaVersion: WAREHOUSE_STOCK_SCHEMA_VERSION,
        warehouseId: stock.warehouseId,
        quantities,
    };
}

/** A stored stock record as the domain's. */
function fromPersisted(record: IPersistedWarehouseStock): WarehouseStock {
    const warehouseId = toWarehouseId(record.warehouseId);
    const entries = record.quantities.map(({ productId, quantity }): [MenuItemId, Count] => {
        const id = toMenuItemId(productId);
        const count = toCount(quantity);
        return [id, count];
    });
    const quantities = OrderedMap(entries);
    return WarehouseStock.create({ warehouseId, quantities });
}

/**
 * The `warehouse-stock` store of the fake backend: how many of each Ubigo product each warehouse
 * has, seeded from the sample stock and restored by a reset.
 */
export const WAREHOUSE_STOCK_STORE: IStoreDefinition<IPersistedWarehouseStock> = {
    database: StorageDatabase.FakeBackend,
    name: 'warehouse-stock',
    schemaVersion: WAREHOUSE_STOCK_SCHEMA_VERSION,
    seedVersion: 1,
    keyOf: (record) => record.warehouseId,
    seed: () => SAMPLE_STOCK.map(toPersisted),
    migrations: [],
    isRecord: isPersistedWarehouseStock,
};

/**
 * Ubigo's warehouses and their stock in the fake backend (FND-97, FND-99): the locations of
 * Ubigo's own store, each with its own stock of Ubigo's products. The warehouses are sample data
 * in the code; their stock is stored, so it survives a restart, and a reset restores it. The
 * Orders fake uses it, which the module graph allows (Orders uses Restaurants), to find the
 * warehouse serving an order's products, to reserve them when the order is placed (FND-100), and
 * to put them back when it does not go ahead (U197); the Restaurants fake, to show the store as
 * a place sees it (U204). A warehouse is only a stop on the route: it neither accepts nor
 * declines. It goes away with the fakes.
 */
export class FakeWarehouses {
    private readonly store: FakeStore<IPersistedWarehouseStock>;

    constructor(backend: IndexedDbFakeBackendData) {
        this.store = backend.store(WAREHOUSE_STOCK_STORE);
    }

    /** Ubigo's warehouses, in the sample data's order. */
    warehouses(): readonly Warehouse[] {
        return SAMPLE_WAREHOUSES;
    }

    /** A warehouse's stock now, or `undefined` when there is no such warehouse. */
    async stockOf(warehouseId: WarehouseId): Promise<WarehouseStock | undefined> {
        const record = await this.store.get(warehouseId);
        return record === undefined ? undefined : fromPersisted(record);
    }

    /**
     * The warehouses that have at least the quantity asked for of every product asked for, in the
     * sample data's order: those an order of these products could be served from (FND-97).
     */
    async warehousesHolding(wanted: OrderedMap<MenuItemId, Count>): Promise<readonly Warehouse[]> {
        const records = await this.store.getAll();
        const holdingIds = records
            .map(fromPersisted)
            .filter((stock) => stock.holds(wanted))
            .map((stock) => stock.warehouseId);
        const holding = new Set(holdingIds);
        return SAMPLE_WAREHOUSES.filter((warehouse) => holding.has(warehouse.id));
    }

    /**
     * The warehouse an order of these products is served from (FND-97, U204): of those within
     * range of the address that hold them all, the nearest the driver's route through the
     * order's restaurants to the address. `undefined` when no warehouse in range holds them all,
     * so they are out of stock there.
     */
    async servingWarehouse(
        wanted: OrderedMap<MenuItemId, Count>,
        place: IDeliveryPlace,
        route: readonly GeoPoint[],
    ): Promise<Warehouse | undefined> {
        const holding = await this.warehousesHolding(wanted);
        const inRange = holding.filter((warehouse) => isInRange(warehouse, place));
        return nearestToRoute(inRange, route);
    }

    /**
     * Ubigo's store as a place sees it (U197, U204): placed at the nearest warehouse in range,
     * its products that no warehouse in range has any of made unavailable, shown Out of stock;
     * `undefined` when no warehouse is in range, so the store does not deliver there.
     */
    async storeFor(place: IDeliveryPlace): Promise<ISampleRestaurant | undefined> {
        const inRange = SAMPLE_WAREHOUSES.filter((warehouse) => isInRange(warehouse, place));
        const nearest = nearestToRoute(inRange, [place.position]);
        if (nearest === undefined) {
            return undefined;
        }
        const inRangeIds = inRange.map((warehouse) => warehouse.id);
        const ids = new Set(inRangeIds);
        const records = await this.store.getAll();
        const inStock = records
            .map(fromPersisted)
            .filter((stock) => ids.has(stock.warehouseId))
            .flatMap((stock) =>
                stock.quantities
                    .filter((quantity) => quantity > 0)
                    .keySeq()
                    .toArray(),
            );
        const store = ubigoStoreAt(nearest);
        const available = new Set(inStock);
        const menu = stockedMenu(store.menu, available);
        return Object.freeze({ ...store, menu });
    }

    /**
     * Demo's control: sets how many of a Ubigo product a warehouse has, such as none, to show a
     * product out of stock there.
     */
    async setQuantity(
        warehouseId: WarehouseId,
        productId: MenuItemId,
        quantity: Count,
    ): Promise<Result<WarehouseStock, WarehouseControlFailure>> {
        const product = UBIGO_PRODUCTS_MENU.item(productId);
        if (product === undefined) {
            return fail(WarehouseControlFailure.UnknownProduct);
        }
        const written = await this.store.update(warehouseId, (current) => {
            if (current === undefined) {
                return undefined;
            }
            const stock = fromPersisted(current);
            const changed = stock.withQuantity(productId, quantity);
            return toPersisted(changed);
        });
        if (written === undefined) {
            return fail(WarehouseControlFailure.NotFound);
        }
        const stock = fromPersisted(written);
        return succeed(stock);
    }

    /**
     * Reserves an order's Ubigo products in a warehouse when the order is placed (FND-100): takes
     * them out of its stock in one transaction, so two orders cannot both have the last one. It
     * refuses, taking nothing, when the warehouse does not hold every product asked for.
     */
    async reserve(
        warehouseId: WarehouseId,
        wanted: OrderedMap<MenuItemId, Count>,
    ): Promise<Result<WarehouseStock, WarehouseReservationFailure>> {
        let failure: WarehouseReservationFailure | undefined;
        const written = await this.store.update(warehouseId, (current) => {
            if (current === undefined) {
                failure = WarehouseReservationFailure.NotFound;
                return undefined;
            }
            const stock = fromPersisted(current);
            if (!stock.holds(wanted)) {
                failure = WarehouseReservationFailure.OutOfStock;
                return current;
            }
            const left = stock.less(wanted);
            return toPersisted(left);
        });
        if (failure !== undefined || written === undefined) {
            return fail(failure ?? WarehouseReservationFailure.NotFound);
        }
        const stock = fromPersisted(written);
        return succeed(stock);
    }

    /**
     * Puts an order's reserved products back into a warehouse's stock when the order, or its
     * Ubigo part, does not go ahead (U197).
     */
    async release(
        warehouseId: WarehouseId,
        returned: OrderedMap<MenuItemId, Count>,
    ): Promise<Result<WarehouseStock, typeof WarehouseReservationFailure.NotFound>> {
        const written = await this.store.update(warehouseId, (current) => {
            if (current === undefined) {
                return undefined;
            }
            const stock = fromPersisted(current);
            const restored = stock.plus(returned);
            return toPersisted(restored);
        });
        if (written === undefined) {
            return fail(WarehouseReservationFailure.NotFound);
        }
        const stock = fromPersisted(written);
        return succeed(stock);
    }
}
