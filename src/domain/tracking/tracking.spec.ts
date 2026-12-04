import { List } from 'immutable';
import { describe, expect, it } from 'vitest';

import { OrderStatus } from '../orders/order-status';
import { toOrderId } from '../system/ids/order-id';
import { GeoPoint } from '../system/places/geo-point';
import { Instant } from '../system/time/instant';
import { Driver } from './driver';
import { DriverPhase } from './driver-phase';
import { TrackedOrder } from './tracked-order';
import { Vehicle } from './vehicle';

const RESTAURANT = GeoPoint.at(41.325, 19.8131);
const ADDRESS = GeoPoint.at(41.3262, 19.8152);
const NOW = Instant.ofEpochMilliseconds(1_796_299_200_000);
const ARBEN = Driver.create({ firstName: 'Arben', vehicle: Vehicle.Scooter });

function tracked(driver: Driver | null, position: GeoPoint | null): TrackedOrder {
    return TrackedOrder.create({
        orderId: toOrderId('order-1'),
        status: OrderStatus.Preparing,
        driver,
        driverPhase: DriverPhase.ToRestaurant,
        driverPosition: position,
        restaurantPosition: RESTAURANT,
        deliveryPosition: ADDRESS,
        routeAhead: List(),
        stops: List(),
        estimatedArrivalAt: NOW,
        asOf: NOW,
    });
}

describe('a driver', () => {
    it('has a first name and a vehicle', () => {
        const fields = [ARBEN.firstName, ARBEN.vehicle];

        expect(fields).toEqual(['Arben', Vehicle.Scooter]);
    });

    it('needs a first name', () => {
        const making = (): Driver => Driver.create({ firstName: ' ', vehicle: Vehicle.Scooter });

        expect(making).toThrow(RangeError);
    });
});

describe('a tracked order', () => {
    it.each<[string, Driver | null, GeoPoint | null, boolean]>([
        ['shows the driver where they are', ARBEN, RESTAURANT, true],
        ['shows no driver before one is assigned', null, null, false],
    ])('%s', (_name, driver, position, isExpected) => {
        const order = tracked(driver, position);

        const hasDriver = order.hasDriver();

        expect(hasDriver).toBe(isExpected);
    });

    it.each<[string, Driver | null, GeoPoint | null]>([
        ['a driver with no position', ARBEN, null],
        ['a position with no driver', null, RESTAURANT],
    ])('refuses %s', (_name, driver, position) => {
        const making = (): TrackedOrder => tracked(driver, position);

        expect(making).toThrow(RangeError);
    });
});
