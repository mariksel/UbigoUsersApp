import { OrderedMap } from 'immutable';
import { afterEach, describe, expect, it } from 'vitest';

import type { MenuItemId } from '../../domain/restaurants/menu-item-id';
import { toMenuItemId } from '../../domain/restaurants/menu-item-id';
import { RestaurantKind } from '../../domain/restaurants/restaurant-kind';
import { toWarehouseId } from '../../domain/restaurants/warehouse-id';
import { City } from '../../domain/system/albania/city';
import type { Count } from '../../domain/system/math/math';
import { toCount } from '../../domain/system/math/math';
import type { ITestFakeBackend } from '../system/fake-backend/fake-backend.testing';
import { testFakeBackend } from '../system/fake-backend/fake-backend.testing';
import { DEMO_PLACE, DURRES_PLACE, tiranaPlace } from './demo-place.testing';
import { FakeWarehouses } from './fake-warehouses';
import { isPersistedWarehouseStock } from './persisted-warehouse-stock';
import { UBIGO_PRODUCTS_MENU, UBIGO_STORE_ID } from './ubigo-store';
import { WarehouseControlFailure } from './warehouse-control-failure';
import { WarehouseReservationFailure } from './warehouse-reservation-failure';

const WEST = toWarehouseId('ubigo-tirana-west');
const EAST = toWarehouseId('ubigo-tirana-east');
const DURRES = toWarehouseId('ubigo-durres');
const WATER = toMenuItemId('ubigo-water-0-5l');
const COLA = toMenuItemId('ubigo-cola-0-33l');
const NAPKINS = toMenuItemId('ubigo-napkins');
const CRISPS = toMenuItemId('ubigo-crisps');
/** Byrektore Lulja's position, a restaurant an order's route goes through. */
const LULJA = tiranaPlace(41.329, 19.8215).position;
/** A place in Tirana more than 7 km from every warehouse. */
const FAR_AWAY = tiranaPlace(41.4, 19.7);

/** Products wanted, by ID, with how many of each. */
type Wanted = OrderedMap<MenuItemId, Count>;

/** The warehouses fake and its fake backend, for one test. */
interface IFixture {
    readonly warehouses: FakeWarehouses;
    readonly test: ITestFakeBackend;
}

let opened: ITestFakeBackend[] = [];

/** The warehouses fake over fresh storage, or the storage given, closed after the test. */
function warehousesFor(factory?: IDBFactory): IFixture {
    const test = testFakeBackend(factory);
    opened = [...opened, test];
    const warehouses = new FakeWarehouses(test.backend);
    return { warehouses, test };
}

/** An order of products, by ID and quantity. */
function wanting(...entries: readonly (readonly [string, number])[]): Wanted {
    const pairs = entries.map(([id, quantity]): [MenuItemId, Count] => [
        toMenuItemId(id),
        toCount(quantity),
    ]);
    return OrderedMap(pairs);
}

afterEach(async () => {
    const closing = opened.map(({ backend }) => backend.close());
    opened = [];
    await Promise.all(closing);
});

describe("Ubigo's store", () => {
    it('has its products as a menu, by category', () => {
        const names = UBIGO_PRODUCTS_MENU.categories.map((category) => category.name);

        const categories = names.toArray();

        expect(UBIGO_STORE_ID).toBe(RestaurantKind.Ubigo);
        expect(categories).toEqual(['Drinks', 'Snacks', 'Household']);
    });
});

describe("Ubigo's warehouses", () => {
    it('are several, in different areas and cities', () => {
        const { warehouses } = warehousesFor();

        const listed = warehouses.warehouses();

        const cities = listed.map((warehouse) => warehouse.city);
        const areas = listed.map((warehouse) => warehouse.area);
        expect(cities).toEqual([City.Tirana, City.Tirana, City.Durres]);
        expect(areas).toEqual(['Laprakë', 'Kodra e Diellit', 'Plazh']);
    });

    it('each start with their own stock', async () => {
        const { warehouses } = warehousesFor();

        const west = await warehouses.stockOf(WEST);
        const east = await warehouses.stockOf(EAST);

        const westCola = west?.quantityOf(COLA);
        const eastCola = east?.quantityOf(COLA);
        expect(westCola).toBe(80);
        expect(eastCola).toBe(0);
    });

    it('have no stock for an unknown warehouse', async () => {
        const { warehouses } = warehousesFor();
        const unknown = toWarehouseId('nowhere');

        const stock = await warehouses.stockOf(unknown);

        expect(stock).toBeUndefined();
    });

    it.each<[string, Wanted, readonly string[]]>([
        [
            'water',
            wanting(['ubigo-water-0-5l', 2]),
            ['ubigo-tirana-west', 'ubigo-tirana-east', 'ubigo-durres'],
        ],
        ['cola', wanting(['ubigo-cola-0-33l', 1]), ['ubigo-tirana-west', 'ubigo-durres']],
        [
            'napkins and chocolate',
            wanting(['ubigo-napkins', 1], ['ubigo-chocolate', 1]),
            ['ubigo-tirana-west'],
        ],
        ['more water than any has', wanting(['ubigo-water-0-5l', 500]), []],
    ])('find those holding %s', async (_case, wanted, expected) => {
        const { warehouses } = warehousesFor();

        const holding = await warehouses.warehousesHolding(wanted);

        const ids = holding.map((warehouse) => warehouse.id);
        expect(ids).toEqual(expected);
    });

    it("set a product's stock, as Demo's control does, which survives a restart", async () => {
        const first = warehousesFor();
        const none = toCount(0);

        const set = await first.warehouses.setQuantity(DURRES, WATER, none);
        await first.test.backend.close();
        const second = warehousesFor(first.test.factory);
        const kept = await second.warehouses.stockOf(DURRES);

        const water = kept?.quantityOf(WATER);
        expect(set.isOk).toBe(true);
        expect(water).toBe(0);
    });

    it("reserve an order's products when it is placed, taking them out of stock", async () => {
        const { warehouses } = warehousesFor();
        const wanted = wanting(['ubigo-water-0-5l', 20], ['ubigo-cola-0-33l', 5]);

        const reserved = await warehouses.reserve(WEST, wanted);

        const west = await warehouses.stockOf(WEST);
        const water = west?.quantityOf(WATER);
        const cola = west?.quantityOf(COLA);
        expect(reserved.isOk).toBe(true);
        expect(water).toBe(100);
        expect(cola).toBe(75);
    });

    it('refuse to reserve what a warehouse does not hold, taking nothing', async () => {
        const { warehouses } = warehousesFor();
        const wanted = wanting(['ubigo-water-0-5l', 1], ['ubigo-cola-0-33l', 1]);

        const reserved = await warehouses.reserve(EAST, wanted);

        const east = await warehouses.stockOf(EAST);
        const water = east?.quantityOf(WATER);
        expect(reserved).toEqual({ isOk: false, code: WarehouseReservationFailure.OutOfStock });
        expect(water).toBe(60);
    });

    it('reserve the last one for only one of two orders placed at once', async () => {
        const { warehouses } = warehousesFor();
        const one = toCount(1);
        await warehouses.setQuantity(DURRES, WATER, one);
        const wanted = wanting(['ubigo-water-0-5l', 1]);

        const first = warehouses.reserve(DURRES, wanted);
        const second = warehouses.reserve(DURRES, wanted);
        const results = await Promise.all([first, second]);

        const accepted = results.filter((result) => result.isOk);
        expect(accepted).toHaveLength(1);
    });

    it('refuse to reserve in an unknown warehouse', async () => {
        const { warehouses } = warehousesFor();
        const unknown = toWarehouseId('nowhere');
        const wanted = wanting(['ubigo-water-0-5l', 1]);

        const reserved = await warehouses.reserve(unknown, wanted);

        expect(reserved).toEqual({ isOk: false, code: WarehouseReservationFailure.NotFound });
    });

    it("put an order's products back when it does not go ahead", async () => {
        const { warehouses } = warehousesFor();
        const wanted = wanting(['ubigo-water-0-5l', 20]);
        await warehouses.reserve(WEST, wanted);

        const released = await warehouses.release(WEST, wanted);

        const west = await warehouses.stockOf(WEST);
        const water = west?.quantityOf(WATER);
        expect(released.isOk).toBe(true);
        expect(water).toBe(120);
    });

    it('refuse to put products back into an unknown warehouse', async () => {
        const { warehouses } = warehousesFor();
        const unknown = toWarehouseId('nowhere');
        const wanted = wanting(['ubigo-water-0-5l', 1]);

        const released = await warehouses.release(unknown, wanted);

        expect(released).toEqual({ isOk: false, code: WarehouseReservationFailure.NotFound });
    });

    it('restore the sample stock on a reset', async () => {
        const { warehouses, test } = warehousesFor();
        const none = toCount(0);
        await warehouses.setQuantity(WEST, NAPKINS, none);

        await test.backend.reset();

        const west = await warehouses.stockOf(WEST);
        const napkins = west?.quantityOf(NAPKINS);
        expect(napkins).toBe(50);
    });

    it.each<[string, string, string, WarehouseControlFailure]>([
        ['an unknown warehouse', 'nowhere', 'ubigo-water-0-5l', WarehouseControlFailure.NotFound],
        [
            'a product not Ubigo’s',
            'ubigo-tirana-west',
            'lulja-simit',
            WarehouseControlFailure.UnknownProduct,
        ],
    ])('refuse setting the stock of %s', async (_case, warehouse, product, code) => {
        const { warehouses } = warehousesFor();
        const warehouseId = toWarehouseId(warehouse);
        const productId = toMenuItemId(product);
        const one = toCount(1);

        const set = await warehouses.setQuantity(warehouseId, productId, one);

        expect(set).toEqual({ isOk: false, code });
    });

    const stored = (quantities: unknown): unknown => ({
        schemaVersion: 1,
        warehouseId: 'ubigo-durres',
        quantities,
    });

    it.each<[string, unknown, boolean]>([
        ['a stock record', stored([{ productId: 'ubigo-napkins', quantity: 3 }]), true],
        ['a negative quantity', stored([{ productId: 'ubigo-napkins', quantity: -1 }]), false],
        ['no list', stored('none'), false],
        ['no object', 'stock', false],
    ])('read %s as stored stock: %s', (_case, value, isExpected) => {
        const isStock = isPersistedWarehouseStock(value);

        expect(isStock).toBe(isExpected);
    });
});

describe('the warehouse serving an order', () => {
    it('is the nearest the address for Ubigo products alone', async () => {
        const { warehouses } = warehousesFor();
        const wanted = wanting(['ubigo-water-0-5l', 2]);

        const serving = await warehouses.servingWarehouse(wanted, DEMO_PLACE, [
            DEMO_PLACE.position,
        ]);

        expect(serving?.id).toBe(WEST);
    });

    it('is the nearest the route through the order’s restaurants', async () => {
        const { warehouses } = warehousesFor();
        const wanted = wanting(['ubigo-water-0-5l', 2]);
        const route = [LULJA, DEMO_PLACE.position];

        const serving = await warehouses.servingWarehouse(wanted, DEMO_PLACE, route);

        expect(serving?.id).toBe(EAST);
    });

    it('is the next nearest when the nearest does not hold everything', async () => {
        const { warehouses } = warehousesFor();
        const none = toCount(0);
        await warehouses.setQuantity(WEST, CRISPS, none);
        const wanted = wanting(['ubigo-crisps', 1]);

        const serving = await warehouses.servingWarehouse(wanted, DEMO_PLACE, [
            DEMO_PLACE.position,
        ]);

        expect(serving?.id).toBe(EAST);
    });

    it.each<[string, Wanted]>([
        ['more than any holds', wanting(['ubigo-napkins', 51])],
        [
            'products no one warehouse holds together',
            wanting(['ubigo-napkins', 1], ['ubigo-cola-0-33l', 81]),
        ],
    ])('is none in range for %s, so they are out of stock', async (_case, wanted) => {
        const { warehouses } = warehousesFor();

        const serving = await warehouses.servingWarehouse(wanted, DEMO_PLACE, [
            DEMO_PLACE.position,
        ]);

        expect(serving).toBeUndefined();
    });

    it('is none for a place out of every warehouse’s range', async () => {
        const { warehouses } = warehousesFor();
        const wanted = wanting(['ubigo-water-0-5l', 1]);

        const serving = await warehouses.servingWarehouse(wanted, FAR_AWAY, [FAR_AWAY.position]);

        expect(serving).toBeUndefined();
    });
});

describe("Ubigo's store as a place sees it", () => {
    it('is at the nearest warehouse in range, open around the clock', async () => {
        const { warehouses } = warehousesFor();

        const store = await warehouses.storeFor(DEMO_PLACE);

        const restaurant = store?.restaurant;
        const isAroundTheClock = restaurant?.openingHours.isAroundTheClock();
        expect(restaurant?.id).toBe(UBIGO_STORE_ID);
        expect(restaurant?.neighbourhood).toBe('Laprakë');
        expect(isAroundTheClock).toBe(true);
    });

    it('shows out of stock the products no warehouse in range has', async () => {
        const { warehouses } = warehousesFor();
        const none = toCount(0);
        await warehouses.setQuantity(WEST, NAPKINS, none);

        const store = await warehouses.storeFor(DEMO_PLACE);

        const napkins = store?.menu.item(NAPKINS);
        const water = store?.menu.item(WATER);
        expect(napkins?.isAvailable).toBe(false);
        expect(water?.isAvailable).toBe(true);
    });

    it('is served in Durrës by the Durrës warehouse, with what it holds', async () => {
        const { warehouses } = warehousesFor();

        const store = await warehouses.storeFor(DURRES_PLACE);

        const crisps = store?.menu.item(CRISPS);
        const cola = store?.menu.item(COLA);
        expect(store?.restaurant.city).toBe(City.Durres);
        expect(crisps?.isAvailable).toBe(false);
        expect(cola?.isAvailable).toBe(true);
    });

    it('does not deliver where no warehouse is in range', async () => {
        const { warehouses } = warehousesFor();

        const store = await warehouses.storeFor(FAR_AWAY);

        expect(store).toBeUndefined();
    });
});
