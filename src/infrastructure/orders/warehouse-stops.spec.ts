import { OrderedMap } from 'immutable';
import { afterEach, describe, expect, it } from 'vitest';

import type { IDeliveryPartRequest } from '../../application-core/orders/delivery-request';
import { MANUAL_CLOCK_START } from '../../application-core/system/time/manual-clock.testing';
import { OrderFailure } from '../../domain/orders/order-failure';
import type { MenuItemId } from '../../domain/restaurants/menu-item-id';
import { toMenuItemId } from '../../domain/restaurants/menu-item-id';
import { toWarehouseId } from '../../domain/restaurants/warehouse-id';
import { toOrderId } from '../../domain/system/ids/order-id';
import type { Count } from '../../domain/system/math/math';
import { toCount } from '../../domain/system/math/math';
import type { FailureCode, Result } from '../../domain/system/results/result';
import { FakeWarehouses } from '../restaurants/fake-warehouses';
import { sampleRestaurant, SampleRestaurantId } from '../restaurants/sample-restaurants';
import { UBIGO_STORE_ID } from '../restaurants/ubigo-store';
import type { ITestFakeBackend } from '../system/fake-backend/fake-backend.testing';
import { testFakeBackend } from '../system/fake-backend/fake-backend.testing';
import { toIsoTime } from '../system/time/iso-time';
import { BYREK } from './orders.testing';
import { isPersistedWarehouseReservation } from './persisted-warehouse-reservation';
import { DEMO_HOME_ADDRESS } from './sample-orders';
import type { IWarehousePlacing, IWarehouseStop } from './warehouse-stops';
import { WAREHOUSE_RESERVATIONS_STORE, WarehouseStops } from './warehouse-stops';

const WEST = toWarehouseId('ubigo-tirana-west');
const EAST = toWarehouseId('ubigo-tirana-east');
const WATER = toMenuItemId('ubigo-water-0-5l');
const ORDER = toOrderId('order-1');

/** Ubigo's products asked for, by ID and quantity. */
function ubigoPart(...entries: readonly (readonly [string, number])[]): IDeliveryPartRequest {
    const items = entries.map(([id, quantity]) => ({
        menuItemId: toMenuItemId(id),
        optionIds: [],
        quantity: toCount(quantity),
    }));
    return { restaurantId: UBIGO_STORE_ID, items };
}

const LULJA_SAMPLE = sampleRestaurant(SampleRestaurantId.ByrektoreLulja);

const LULJA_PART: IDeliveryPartRequest = {
    restaurantId: SampleRestaurantId.ByrektoreLulja,
    items: [BYREK],
};

/** The value of a result that must have succeeded. */
function valueOf<T>(result: Result<T, FailureCode>): T {
    if (!result.isOk) {
        throw new Error(`Expected a success, not ${result.code}.`);
    }
    return result.value;
}

/** The stop of a placing that must reserve something. */
function stopOf(placing: IWarehousePlacing): IWarehouseStop {
    if (placing.stop === null) {
        throw new Error('Expected a warehouse stop.');
    }
    return placing.stop;
}

interface IFixture {
    readonly stops: WarehouseStops;
    readonly warehouses: FakeWarehouses;
    readonly test: ITestFakeBackend;
}

let opened: ITestFakeBackend[] = [];

function fixture(): IFixture {
    const test = testFakeBackend();
    opened = [...opened, test];
    const warehouses = new FakeWarehouses(test.backend);
    const stops = new WarehouseStops(test.backend, warehouses);
    return { stops, warehouses, test };
}

async function waterAt(warehouses: FakeWarehouses, warehouse = WEST): Promise<Count | undefined> {
    const stock = await warehouses.stockOf(warehouse);
    return stock?.quantityOf(WATER);
}

afterEach(async () => {
    const closing = opened.map(({ backend }) => backend.close());
    opened = [];
    await Promise.all(closing);
});

describe('placing with the warehouses', () => {
    it('finds restaurants as the sample data holds them when there are no Ubigo products', async () => {
        const { stops } = fixture();

        const result = await stops.placingFor([LULJA_PART], DEMO_HOME_ADDRESS);

        const placing = valueOf(result);
        const lulja = placing.samples(SampleRestaurantId.ByrektoreLulja);
        expect(placing.stop).toBeNull();
        expect(lulja).toBe(LULJA_SAMPLE);
    });

    it('serves Ubigo products alone from the warehouse nearest the address', async () => {
        const { stops } = fixture();
        const part = ubigoPart(['ubigo-water-0-5l', 2], ['ubigo-water-0-5l', 1]);

        const result = await stops.placingFor([part], DEMO_HOME_ADDRESS);

        const placing = valueOf(result);
        const stop = stopOf(placing);
        const store = placing.samples(UBIGO_STORE_ID);
        const products = stop.products.toArray();
        expect(stop.warehouseId).toBe(WEST);
        expect(products).toEqual([[WATER, 3]]);
        expect(store?.restaurant.neighbourhood).toBe('Laprakë');
    });

    it('serves them from the warehouse nearest the route through the restaurants', async () => {
        const { stops } = fixture();
        const part = ubigoPart(['ubigo-water-0-5l', 1]);

        const result = await stops.placingFor([LULJA_PART, part], DEMO_HOME_ADDRESS);

        const placing = valueOf(result);
        const stop = stopOf(placing);
        const lulja = placing.samples(SampleRestaurantId.ByrektoreLulja);
        expect(stop.warehouseId).toBe(EAST);
        expect(lulja).toBe(LULJA_SAMPLE);
    });

    it('refuses them as out of stock when no warehouse in range holds them all', async () => {
        const { stops } = fixture();
        const part = ubigoPart(['ubigo-napkins', 51]);

        const result = await stops.placingFor([part], DEMO_HOME_ADDRESS);

        expect(result).toEqual({ isOk: false, code: OrderFailure.OutOfStock });
    });
});

describe('reserving in a warehouse', () => {
    const twenty = toCount(20);
    const stop: IWarehouseStop = {
        warehouseId: WEST,
        products: OrderedMap<MenuItemId, Count>([[WATER, twenty]]),
    };

    it('takes the products out of stock once, however often it is asked', async () => {
        const { stops, warehouses } = fixture();

        const first = await stops.reserve(ORDER, stop);
        const second = await stops.reserve(ORDER, stop);

        const water = await waterAt(warehouses);
        expect([first.isOk, second.isOk]).toEqual([true, true]);
        expect(water).toBe(100);
    });

    it('is refused as out of stock when the warehouse no longer holds them', async () => {
        const { stops, warehouses } = fixture();
        const none = toCount(0);
        await warehouses.setQuantity(WEST, WATER, none);

        const result = await stops.reserve(ORDER, stop);

        expect(result).toEqual({ isOk: false, code: OrderFailure.OutOfStock });
    });

    it('places the order again at the warehouse it reserved in', async () => {
        const { stops } = fixture();
        const eastStop: IWarehouseStop = { ...stop, warehouseId: EAST };
        await stops.reserve(ORDER, eastStop);

        const samples = await stops.samplesOf(ORDER);

        const store = samples(UBIGO_STORE_ID);
        expect(store?.restaurant.neighbourhood).toBe('Kodra e Diellit');
    });

    it('places an order that reserved nothing with the sample data', async () => {
        const { stops } = fixture();

        const samples = await stops.samplesOf(ORDER);

        expect(samples).toBe(sampleRestaurant);
    });

    it('puts the products back once when the order does not go ahead', async () => {
        const { stops, warehouses, test } = fixture();
        await stops.reserve(ORDER, stop);

        await stops.release(ORDER, MANUAL_CLOCK_START);
        await stops.release(ORDER, MANUAL_CLOCK_START);

        const water = await waterAt(warehouses);
        const store = test.backend.store(WAREHOUSE_RESERVATIONS_STORE);
        const record = await store.get(ORDER);
        const releasedAt = toIsoTime(MANUAL_CLOCK_START);
        expect(water).toBe(120);
        expect(record?.releasedAt).toBe(releasedAt);
    });

    it('puts nothing back for an order that reserved nothing', async () => {
        const { stops, warehouses } = fixture();

        await stops.release(ORDER, MANUAL_CLOCK_START);

        const water = await waterAt(warehouses);
        expect(water).toBe(120);
    });
});

describe('a stored reservation', () => {
    const stored = (changes: Readonly<Record<string, unknown>>): unknown => ({
        schemaVersion: 1,
        orderId: 'order-1',
        warehouseId: 'ubigo-tirana-west',
        products: [{ productId: 'ubigo-water-0-5l', quantity: 2 }],
        releasedAt: null,
        ...changes,
    });

    it.each<[string, unknown, boolean]>([
        ['a reservation', stored({}), true],
        ['a released one', stored({ releasedAt: '2026-12-03T12:00:00.000Z' }), true],
        ['no products', stored({ products: 'none' }), false],
        ['a product of none', stored({ products: [{ productId: 'x', quantity: 0 }] }), false],
        ['a release that is no time', stored({ releasedAt: 'soon' }), false],
        ['no warehouse', stored({ warehouseId: 1 }), false],
        ['another schema version', stored({ schemaVersion: 2 }), false],
        ['no object', 'reservation', false],
    ])('reads %s: %s', (_case, value, isExpected) => {
        const isReservation = isPersistedWarehouseReservation(value);

        expect(isReservation).toBe(isExpected);
    });
});
