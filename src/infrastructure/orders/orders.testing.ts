import { SessionStore } from '../../application-core/account/session-store';
import type { IOrderItemRequest } from '../../application-core/orders/order-item-request';
import type { IPlaceOrderRequest } from '../../application-core/orders/order-request';
import { FixedRandomSource } from '../../application-core/system/randomness/fixed-random-source.testing';
import { ManualClock } from '../../application-core/system/time/manual-clock.testing';
import { ManualScheduler } from '../../application-core/system/time/manual-scheduler.testing';
import type { CustomerId } from '../../domain/account/customer-id';
import { toCustomerId } from '../../domain/account/customer-id';
import { Session } from '../../domain/account/session';
import { toSessionId } from '../../domain/account/session-id';
import { Address } from '../../domain/addresses/address';
import { toIdempotencyKey } from '../../domain/system/ids/idempotency-key';
import { toMenuItemId } from '../../domain/restaurants/menu-item-id';
import { toOptionId } from '../../domain/restaurants/option-id';
import { City } from '../../domain/system/albania/city';
import { PhoneNumber } from '../../domain/system/albania/phone-number';
import { dummyInternational, DummyMobile } from '../../domain/system/albania/dummy-phone-numbers';
import type { OrderId } from '../../domain/system/ids/order-id';
import type { RestaurantId } from '../../domain/system/ids/restaurant-id';
import { toCount } from '../../domain/system/math/math';
import type { GeoPoint } from '../../domain/system/places/geo-point';
import { Duration } from '../../domain/system/time/duration';
import type { Instant } from '../../domain/system/time/instant';
import { DEMO_CUSTOMER_ID } from '../account/persisted-account';
import { ACCOUNTS_STORE } from '../account/persisted-account';
import { SampleRestaurantId } from '../restaurants/sample-restaurants';
import type { IndexedDbFakeBackendData } from '../system/fake-backend/indexed-db-fake-backend-data';
import type { ITestFakeBackend } from '../system/fake-backend/fake-backend.testing';
import { testFakeBackend } from '../system/fake-backend/fake-backend.testing';
import { FakeOrdersApi } from './fake-orders-api';
import type { IRidePlan } from './ride-planner';
import { RidePlanner } from './ride-planner';
import { DEMO_HOME_ADDRESS } from './sample-orders';

const RIDE_TO_RESTAURANT_MINUTES = 4;
const RIDE_TO_CUSTOMER_MINUTES = 5;
/** How many fractions the test random source cycles through: a prime, so its IDs differ. */
const DRAW_COUNT = 37;
/** The fractions the test random source draws, for IDs. */
const DRAWS: readonly number[] = Array.from(
    { length: DRAW_COUNT },
    (_, index) => index / DRAW_COUNT,
);

/** Rides for tests: 4 minutes to the restaurant and 5 to the address, for every order. */
export class FixedRidePlanner extends RidePlanner {
    plan(_orderId: OrderId, _restaurant: GeoPoint, _address: GeoPoint): Promise<IRidePlan> {
        const plan: IRidePlan = {
            toRestaurant: Duration.ofMinutes(RIDE_TO_RESTAURANT_MINUTES),
            toCustomer: Duration.ofMinutes(RIDE_TO_CUSTOMER_MINUTES),
        };
        return Promise.resolve(plan);
    }
}

/** A session store in memory, for tests. */
export class MemorySessionStore extends SessionStore {
    private session: Session | null = null;

    readSession(): Promise<Session | null> {
        return Promise.resolve(this.session);
    }

    saveSession(session: Session): Promise<void> {
        this.session = session;
        return Promise.resolve();
    }

    clearSession(): Promise<void> {
        this.session = null;
        return Promise.resolve();
    }
}

/** The Orders fake over a fake backend, with what a test drives it by. */
export interface ITestOrders {
    readonly orders: FakeOrdersApi;
    readonly backend: IndexedDbFakeBackendData;
    readonly factory: ITestFakeBackend['factory'];
    readonly clock: ManualClock;
    readonly scheduler: ManualScheduler;
    readonly sessions: MemorySessionStore;
}

/**
 * The Orders fake for a test, over the storage given or a fresh one, starting at a moment, with
 * rides of 4 and 5 minutes unless told otherwise.
 */
export function testOrders(
    factory?: ITestFakeBackend['factory'],
    start?: Instant,
    rides: RidePlanner = new FixedRidePlanner(),
): ITestOrders {
    const fake = testFakeBackend(factory, start);
    const clock = new ManualClock(start);
    const scheduler = new ManualScheduler(clock);
    const random = new FixedRandomSource(DRAWS);
    const sessions = new MemorySessionStore();
    const orders = new FakeOrdersApi(fake.backend, clock, scheduler, random, sessions, rides);
    return {
        orders,
        backend: fake.backend,
        factory: fake.factory,
        clock,
        scheduler,
        sessions,
    };
}

/** Signs a customer in for a test: a session on the device that their account still has. */
export async function signIn(
    test: ITestOrders,
    customerId: CustomerId = DEMO_CUSTOMER_ID,
): Promise<void> {
    const sessionId = toSessionId(`session-${customerId}`);
    const accounts = test.backend.store(ACCOUNTS_STORE);
    await accounts.put({
        schemaVersion: 1,
        customerId,
        phoneNumber: dummyInternational(DummyMobile.DemoCustomer),
        firstName: 'Demo',
        lastName: 'Customer',
        createdAt: '2026-11-01T09:00:00.000Z',
        sessionIds: [sessionId],
    });
    const phoneNumber = PhoneNumber.create({
        international: dummyInternational(DummyMobile.DemoCustomer),
    });
    const session = Session.create({
        sessionId,
        customerId,
        phoneNumber,
        startedAt: test.clock.now(),
    });
    await test.sessions.saveSession(session);
}

/** One byrek with spinach from Byrektore Lulja, 150 ALL, with no options. */
export const BYREK: IOrderItemRequest = {
    menuItemId: toMenuItemId('lulja-byrek-spinach'),
    optionIds: [],
    quantity: toCount(1),
};

/** Two medium pepperoni pizzas with olives from Pizzeria Vesa, 1,250 ALL each. */
export const PEPPERONI: IOrderItemRequest = {
    menuItemId: toMenuItemId('vesa-pepperoni-pizza'),
    optionIds: [toOptionId('size-medium'), toOptionId('extra-olives')],
    quantity: toCount(2),
};

/** Qofte with fries from Zgara e Agimit, which declines every order. */
export const QOFTE: IOrderItemRequest = {
    menuItemId: toMenuItemId('agimi-qofte'),
    optionIds: [toOptionId('side-fries')],
    quantity: toCount(1),
};

/** An address in Durrës, out of every restaurant's range. */
export const DURRES_ADDRESS = Address.create({
    position: DEMO_HOME_ADDRESS.position,
    city: City.Durres,
    street: DEMO_HOME_ADDRESS.street,
    houseNumber: DEMO_HOME_ADDRESS.houseNumber,
    floor: null,
    apartment: null,
    instructions: null,
    label: null,
});

/** A request to place an order, to the demo customer's home unless told otherwise. */
export function placing(
    restaurantId: RestaurantId = SampleRestaurantId.ByrektoreLulja,
    items: readonly IOrderItemRequest[] = [BYREK],
    key = 'key-1',
): IPlaceOrderRequest {
    return {
        restaurantId,
        items,
        deliveryAddress: DEMO_HOME_ADDRESS,
        noteForRestaurant: 'No onions, please.',
        payWith: null,
        idempotencyKey: toIdempotencyKey(key),
    };
}

/** An order from Zgara e Agimit, which declines every order. */
export const ZGARA_ORDER = placing(SampleRestaurantId.ZgaraEAgimit, [QOFTE]);

/** A customer other than the demo customer. */
export const SOMEONE_ELSE = toCustomerId('someone-else');
