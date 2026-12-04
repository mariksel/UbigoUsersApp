import type { IMessageArrival } from '../../application-core/support/message-arrival';
import { FixedRandomSource } from '../../application-core/system/randomness/fixed-random-source.testing';
import { MANUAL_CLOCK_START } from '../../application-core/system/time/manual-clock.testing';
import { OrderStatus } from '../../domain/orders/order-status';
import type { OrderId } from '../../domain/system/ids/order-id';
import type { Instant } from '../../domain/system/time/instant';
import { FakeSignedInCustomer } from '../account/signed-in-customer';
import type { IDriverAssignments, IDriverRoute } from './driver-assignments';
import { FakeDriverChatApi } from './fake-driver-chat-api';
import { snapshotOf } from './stub-orders.testing';
import type { ITestSupport } from './support.testing';
import { testSupport } from './support.testing';

/** How many fractions the random source cycles through: enough for 32 different IDs. */
const FRACTION_COUNT = 32;

/**
 * Fractions that make a different ID each time, for the first 32 IDs, and none the support chat
 * fake makes, as one random source behind both would: its fractions, in reverse.
 */
const FRACTIONS = Array.from(
    { length: FRACTION_COUNT },
    (_, index) => (FRACTION_COUNT - 1 - index) / FRACTION_COUNT,
);

/** The demo customer's order that is on its way. */
export const ON_THE_WAY = snapshotOf('order-on-the-way', OrderStatus.OnTheWay);

/** The demo customer's order that is still being prepared. */
export const PREPARING = snapshotOf('order-preparing', OrderStatus.Preparing);

/**
 * Drivers' assignments for tests: only those the test gives. A driver given only an assignment
 * has no route, so the fake driver's script does not run for them.
 */
export class StubDriverAssignments implements IDriverAssignments {
    private readonly assigned = new Map<OrderId, Instant>();
    private routes: readonly IDriverRoute[] = [];

    /** It with an order's driver assigned at a moment, the manual clock's start by default. */
    has(orderId: OrderId, at: Instant = MANUAL_CLOCK_START): this {
        this.assigned.set(orderId, at);
        return this;
    }

    /** It with a driver's route, for the demo customer's order, the route's assignment too. */
    follows(route: IDriverRoute): this {
        this.routes = [...this.routes.filter((known) => known.orderId !== route.orderId), route];
        return this.has(route.orderId, route.assignedAt);
    }

    driverAssignedAt(orderId: OrderId): Promise<Instant | undefined> {
        const at = this.assigned.get(orderId);
        return Promise.resolve(at);
    }

    routesOf(): Promise<readonly IDriverRoute[]> {
        return Promise.resolve(this.routes);
    }
}

/** The Support fakes over a fake backend, with the driver chat beside the support chat. */
export interface ITestDriverChat extends ITestSupport {
    readonly assignments: StubDriverAssignments;
    readonly driverChat: FakeDriverChatApi;
}

/**
 * The driver chat fake over a fresh fake backend, or the storage given, as after a restart,
 * beside the support chat fake on the same backend. The orders on their way and being prepared
 * are known, besides the delivered demo order; only the one on its way has a driver assigned.
 */
export function testDriverChat(factory?: ITestSupport['factory']): ITestDriverChat {
    const fake = testSupport(factory);
    fake.orders.has(ON_THE_WAY).has(PREPARING);
    const customers = new FakeSignedInCustomer(fake.backend, fake.sessions);
    const random = new FixedRandomSource(FRACTIONS);
    const assignments = new StubDriverAssignments().has(ON_THE_WAY.order.id);
    const driverChat = new FakeDriverChatApi(
        fake.backend,
        customers,
        fake.orders,
        assignments,
        fake.clock,
        fake.scheduler,
        random,
    );
    return { ...fake, assignments, driverChat };
}

/** Watches a driver chat fake's messages, keeping each arrival in a list. */
export function driverArrivalsOf(driverChat: FakeDriverChatApi): readonly IMessageArrival[] {
    const arrivals: IMessageArrival[] = [];
    driverChat.watchDriverMessages((arrival) => {
        arrivals.push(arrival);
    });
    return arrivals;
}
