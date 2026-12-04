import { afterEach, describe, expect, it } from 'vitest';

import { MANUAL_CLOCK_START } from '../../application-core/system/time/manual-clock.testing';
import { toCustomerId } from '../../domain/account/customer-id';
import { toOrderId } from '../../domain/system/ids/order-id';
import { toRestaurantId } from '../../domain/system/ids/restaurant-id';
import { Duration } from '../../domain/system/time/duration';
import type { IDeliveryPlan } from '../orders/delivery-plan';
import type { IOrderTimeline } from '../orders/order-timeline';
import { cancelByCustomer } from '../orders/order-timeline';
import { ORDERS_STORE } from '../orders/orders-store';
import type { IPersistedOrder } from '../orders/persisted-order';
import { persistedOrder, persistedTimeline, storedOrderOf } from '../orders/persisted-order';
import { DEMO_ORDER_ID, sampleOrders } from '../orders/sample-orders';
import type { IStoredDelivery } from '../orders/stored-delivery';
import { testFakeBackend } from '../system/fake-backend/fake-backend.testing';
import type { IndexedDbFakeBackendData } from '../system/fake-backend/indexed-db-fake-backend-data';
import { OrdersDriverAssignments } from './driver-assignments';

const [RECORD] = sampleOrders({ now: MANUAL_CLOCK_START });
const DELIVERY_ORDER = storedOrderOf(RECORD!);
const CUSTOMER_ID = DELIVERY_ORDER.order.customerId;
const ASSIGNED_AT = MANUAL_CLOCK_START;
const FIVE_MINUTES = Duration.ofMinutes(5);
const TEN_MINUTES = Duration.ofMinutes(10);
const TWENTY_FIVE_MINUTES = Duration.ofMinutes(25);
const AT_RESTAURANT_AT = ASSIGNED_AT.plus(FIVE_MINUTES);
const PICKED_UP_AT = ASSIGNED_AT.plus(TEN_MINUTES);
const ARRIVES_AT = ASSIGNED_AT.plus(TWENTY_FIVE_MINUTES);

/** Another of the customer's orders, under another ID, with another timeline. */
function another(id: string, timeline: IOrderTimeline): IPersistedOrder {
    const record = persistedOrder(DELIVERY_ORDER);
    const persisted = persistedTimeline(timeline);
    return { ...record, id, timeline: persisted };
}

const PICKUP_ORDER = another('pickup-1', {
    ...DELIVERY_ORDER.timeline,
    pickup: { readyAt: MANUAL_CLOCK_START, collectedAt: null },
});

const OPENED: IndexedDbFakeBackendData[] = [];

afterEach(async () => {
    const closing = OPENED.splice(0).map((backend) => backend.close());
    await Promise.all(closing);
});

/** A plan of one stop: assigned, picking up 10 minutes later, arriving 15 after that. */
const PLAN: IDeliveryPlan = {
    driverAssignedAt: ASSIGNED_AT,
    stops: [
        {
            restaurantId: toRestaurantId('restaurant-1'),
            arriveAt: AT_RESTAURANT_AT,
            pickUpAt: PICKED_UP_AT,
            preparationStartsAt: ASSIGNED_AT,
        },
    ],
    deliveredAt: ARRIVES_AT,
};

/** The assignments over a fake backend with the orders given, every delivery on a plan. */
async function assignmentsOf(
    records: readonly IPersistedOrder[],
    plan: IDeliveryPlan = PLAN,
): Promise<OrdersDriverAssignments> {
    const { backend } = testFakeBackend();
    OPENED.push(backend);
    const store = backend.store(ORDERS_STORE);
    const puts = records.flatMap((record) => store.putting(record));
    await backend.write(puts);
    return new OrdersDriverAssignments(backend, {
        deliveryOf: (stored): Promise<IStoredDelivery> => {
            const delivery: IStoredDelivery = {
                orderId: stored.order.id,
                customerId: stored.order.customerId,
                driverStart: stored.restaurantPosition,
                parts: [],
                plan,
                addOnKeys: [],
            };
            return Promise.resolve(delivery);
        },
    });
}

describe("drivers' assignments, from Orders' fakes", () => {
    it("are when a delivery's plan assigns its driver", async () => {
        const assignments = await assignmentsOf([]);

        const at = await assignments.driverAssignedAt(DEMO_ORDER_ID);

        expect(at).toBe(ASSIGNED_AT);
    });

    it.each([
        ['a pickup order', toOrderId(PICKUP_ORDER.id)],
        ['an unknown order', toOrderId('unknown')],
    ])('are none for %s', async (_case, orderId) => {
        const assignments = await assignmentsOf([PICKUP_ORDER]);

        const at = await assignments.driverAssignedAt(orderId);

        expect(at).toBeUndefined();
    });
});

describe("the routes of a customer's drivers (U206)", () => {
    it('are one for each delivery, with its pick-up and arrival, and none for pickup', async () => {
        const assignments = await assignmentsOf([PICKUP_ORDER]);

        const routes = await assignments.routesOf(CUSTOMER_ID, MANUAL_CLOCK_START);

        expect(routes).toEqual([
            {
                orderId: DEMO_ORDER_ID,
                assignedAt: ASSIGNED_AT,
                firstPickUpAt: PICKED_UP_AT,
                arrivesAt: ARRIVES_AT,
                endedUndeliveredAt: undefined,
            },
        ]);
    });

    it("are not another customer's", async () => {
        const assignments = await assignmentsOf([]);
        const someoneElse = toCustomerId('someone-else');

        const routes = await assignments.routesOf(someoneElse, MANUAL_CLOCK_START);

        expect(routes).toEqual([]);
    });

    it('pick up as the driver is assigned for a plan of no stops', async () => {
        const noStops = { ...PLAN, stops: [] };
        const assignments = await assignmentsOf([], noStops);

        const [route] = await assignments.routesOf(CUSTOMER_ID, MANUAL_CLOCK_START);

        expect(route?.firstPickUpAt).toBe(ASSIGNED_AT);
    });

    it('know when an order ended undelivered', async () => {
        const waiting = DELIVERY_ORDER.timeline;
        const { placedAt } = waiting;
        const cancelled = cancelByCustomer(waiting, placedAt);
        const timeline = cancelled.isOk ? cancelled.value : waiting;
        const record = another('cancelled-1', timeline);
        const assignments = await assignmentsOf([record]);

        const routes = await assignments.routesOf(CUSTOMER_ID, ARRIVES_AT);

        const ended = routes.find((route) => route.orderId === toOrderId('cancelled-1'));
        expect(ended?.endedUndeliveredAt).toEqual(placedAt);
    });
});
