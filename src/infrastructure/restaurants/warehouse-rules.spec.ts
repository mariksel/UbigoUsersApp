import { describe, expect, it } from 'vitest';

import { Warehouse } from '../../domain/restaurants/warehouse';
import { toWarehouseId } from '../../domain/restaurants/warehouse-id';
import { City } from '../../domain/system/albania/city';
import { GeoPoint } from '../../domain/system/places/geo-point';
import { tiranaPlace } from './demo-place.testing';
import { detourMetres, isInRange, nearestToRoute } from './warehouse-rules';

/** A warehouse in a city at some degrees. */
function warehouseAt(
    id: string,
    latitude: number,
    longitude: number,
    city: City = City.Tirana,
): Warehouse {
    const position = GeoPoint.at(latitude, longitude);
    const warehouseId = toWarehouseId(id);
    return Warehouse.create({ id: warehouseId, name: id, area: 'Area', city, position });
}

/** About 1.1 km of latitude. */
const STEP = 0.01;

const ADDRESS = GeoPoint.at(41.32, 19.81);
const RESTAURANT = GeoPoint.at(41.32 + 2 * STEP, 19.81);

describe('which warehouse serves an order', () => {
    it.each<[string, Warehouse, boolean]>([
        ['one close by', warehouseAt('near', 41.33, 19.81), true],
        ['one just within 7 km', warehouseAt('edge', 41.38, 19.81), true],
        ['one more than 7 km away', warehouseAt('far', 41.39, 19.81), false],
        ['one in another city', warehouseAt('durres', 41.33, 19.81, City.Durres), false],
    ])('delivers from %s: %s', (_case, warehouse, isExpected) => {
        const place = tiranaPlace(41.32, 19.81);

        const isServing = isInRange(warehouse, place);

        expect(isServing).toBe(isExpected);
    });

    it('measures an order of Ubigo products alone by the distance to the address', () => {
        const warehouse = warehouseAt('north', 41.32 + STEP, 19.81);

        const detour = detourMetres(warehouse, [ADDRESS]);

        const direct = warehouse.position.straightLineMetresTo(ADDRESS);
        expect(detour).toBeCloseTo(direct, 6);
    });

    it('adds nothing for a warehouse on the way from the restaurant to the address', () => {
        const warehouse = warehouseAt('between', 41.32 + STEP, 19.81);

        const detour = detourMetres(warehouse, [RESTAURANT, ADDRESS]);

        expect(detour).toBeLessThan(1);
    });

    it('needs the address at least', () => {
        const warehouse = warehouseAt('any', 41.32, 19.81);

        const measuring = (): number => detourMetres(warehouse, []);

        expect(measuring).toThrow(RangeError);
    });

    it('picks the warehouse nearest the route, not the nearest the address', () => {
        const besideAddress = warehouseAt('beside-address', 41.32, 19.81 + 1.5 * STEP);
        const onTheWay = warehouseAt('on-the-way', 41.32 + STEP, 19.81);

        const nearest = nearestToRoute([besideAddress, onTheWay], [RESTAURANT, ADDRESS]);

        expect(nearest?.id).toBe('on-the-way');
    });

    it('picks the first of equally near warehouses', () => {
        const first = warehouseAt('first', 41.32 + STEP, 19.81);
        const second = warehouseAt('second', 41.32 + STEP, 19.81);

        const nearest = nearestToRoute([first, second], [ADDRESS]);

        expect(nearest?.id).toBe('first');
    });

    it('picks none of no warehouses', () => {
        const nearest = nearestToRoute([], [ADDRESS]);

        expect(nearest).toBeUndefined();
    });
});
