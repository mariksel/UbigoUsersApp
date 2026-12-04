import type { IPlaceDeliveryRequest } from '../../application-core/orders/delivery-request';
import type { IOrderItemRequest } from '../../application-core/orders/order-item-request';
import { FixedRandomSource } from '../../application-core/system/randomness/fixed-random-source.testing';
import { toIdempotencyKey } from '../../domain/system/ids/idempotency-key';
import type { OrderId } from '../../domain/system/ids/order-id';
import type { RestaurantId } from '../../domain/system/ids/restaurant-id';
import { toMenuItemId } from '../../domain/restaurants/menu-item-id';
import { toCount } from '../../domain/system/math/math';
import { GeoPoint } from '../../domain/system/places/geo-point';
import { Duration } from '../../domain/system/time/duration';
import type { Instant } from '../../domain/system/time/instant';
import type { ITestFakeBackend } from '../system/fake-backend/fake-backend.testing';
import { UBIGO_STORE_ID } from '../restaurants/ubigo-store';
import { FakeDeliveryPartsApi } from './fake-delivery-parts-api';
import { MemoryGroups } from './order-groups.testing';
import type { ITestOrders } from './orders.testing';
import { testOrders } from './orders.testing';
import type { RidePlanner } from './ride-planner';
import { RoutePlanner } from './route-planner';
import { DEMO_HOME_ADDRESS } from './sample-orders';

/** How long a test driver takes for each metre: 144 ms, which is 25 km/h. */
const MS_PER_METRE = 144;
/** How many fractions the test random source cycles through, unlike the Orders fake's. */
const DRAW_COUNT = 41;
const DRAWS: readonly number[] = Array.from(
    { length: DRAW_COUNT },
    (_, index) => (2 * index + 1) / (2 * DRAW_COUNT),
);

const START_LATITUDE = 41.333;
const START_LONGITUDE = 19.815;

/** Where every test driver sets off from: north of the city centre. */
export const TEST_DRIVER_START = GeoPoint.at(START_LATITUDE, START_LONGITUDE);

/** Rides for tests: straight lines at 25 km/h, every driver setting off from one place. */
export class StraightRoutePlanner extends RoutePlanner {
    driverStart(_orderId: OrderId, _firstRestaurant: GeoPoint): GeoPoint {
        return TEST_DRIVER_START;
    }

    rideTime(from: GeoPoint, to: GeoPoint): Promise<Duration> {
        const metres = from.straightLineMetresTo(to);
        const milliseconds = Math.round(metres * MS_PER_METRE);
        const ride = Duration.ofMilliseconds(milliseconds);
        return Promise.resolve(ride);
    }
}

/** The deliveries fake over the Orders fake, with what a test drives them by. */
export interface ITestDeliveries extends ITestOrders {
    readonly deliveries: FakeDeliveryPartsApi;
    readonly routes: RoutePlanner;
    /** The group orders the deliveries fake and the Checkout fake reach, in memory. */
    readonly groups: MemoryGroups;
}

/**
 * The deliveries fake for a test, over the storage given or a fresh one, with straight rides
 * unless told otherwise; `rides` are those of single orders, as `testOrders` takes them.
 */
export function testDeliveries(
    factory?: ITestFakeBackend['factory'],
    start?: Instant,
    routes: RoutePlanner = new StraightRoutePlanner(),
    rides?: RidePlanner,
): ITestDeliveries {
    const test = testOrders(factory, start, rides);
    const random = new FixedRandomSource(DRAWS);
    const groups = new MemoryGroups();
    const deliveries = new FakeDeliveryPartsApi(
        test.orders,
        test.backend,
        test.clock,
        random,
        routes,
        groups,
    );
    return { ...test, deliveries, routes, groups };
}

/** Fries from Kodra Burger Co., 250 ALL. */
export const FRIES: IOrderItemRequest = {
    menuItemId: toMenuItemId('kodra-fries'),
    optionIds: [],
    quantity: toCount(1),
};

/** Miso soup from Hana Sushi Bar, 350 ALL. */
export const MISO: IOrderItemRequest = {
    menuItemId: toMenuItemId('hana-miso-soup'),
    optionIds: [],
    quantity: toCount(1),
};

/** A bottle of water from Ubigo's own store, 50 ALL. */
export const UBIGO_WATER: IOrderItemRequest = {
    menuItemId: toMenuItemId('ubigo-water-0-5l'),
    optionIds: [],
    quantity: toCount(1),
};

/** Ubigo's own store, whose products ride with a delivery from a warehouse (U161). */
export const UBIGO_STORE = UBIGO_STORE_ID;

/** A request to place a delivery of these parts to the demo customer's home. */
export function placingDelivery(
    parts: readonly (readonly [RestaurantId, readonly IOrderItemRequest[]])[],
    key = 'delivery-1',
): IPlaceDeliveryRequest {
    return {
        parts: parts.map(([restaurantId, items]) => ({ restaurantId, items })),
        deliveryAddress: DEMO_HOME_ADDRESS,
        noteForRestaurant: '',
        payWith: null,
        idempotencyKey: toIdempotencyKey(key),
    };
}
