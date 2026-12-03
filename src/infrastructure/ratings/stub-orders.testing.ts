import { List } from 'immutable';

import type { IOrderChange } from '../../application-core/orders/order-change';
import type { IOrderPage } from '../../application-core/orders/order-page';
import type { IOrderSnapshot } from '../../application-core/orders/order-snapshot';
import type {
    CancelOrderFailure,
    PlaceOrderFailure,
    QuoteFailure,
    ReadOrderFailure,
} from '../../application-core/orders/orders-api';
import { OrdersApi } from '../../application-core/orders/orders-api';
import type { ISubscription } from '../../application-core/system/subscription';
import { MANUAL_CLOCK_START } from '../../application-core/system/time/manual-clock.testing';
import { DeclineReason } from '../../domain/orders/decline-reason';
import { Order } from '../../domain/orders/order';
import type { OrderQuote } from '../../domain/orders/order-quote';
import { OrderStatus, isActiveStatus } from '../../domain/orders/order-status';
import { OrderVersion } from '../../domain/orders/order-version';
import type { IStatusChange } from '../../domain/orders/status-change';
import type { OrderId } from '../../domain/system/ids/order-id';
import { toOrderId } from '../../domain/system/ids/order-id';
import type { Result } from '../../domain/system/results/result';
import { fail, succeed } from '../../domain/system/results/result';
import { Duration } from '../../domain/system/time/duration';
import type { Instant } from '../../domain/system/time/instant';
import { snapshotAt } from '../orders/order-snapshots';
import { storedOrderOf } from '../orders/persisted-order';
import { sampleOrders } from '../orders/sample-orders';

const PREPARATION_MINUTES = 15;

/** A method the tests do not call. */
function notUsed(): Promise<never> {
    const error = new Error('Not used in these tests.');
    return Promise.reject(error);
}
const ARRIVAL_MINUTES = 30;

/** The demo customer's delivered order from Kodra Burger Co., as the Orders fake seeds it. */
function demoSnapshot(): IOrderSnapshot {
    const [record] = sampleOrders({ now: MANUAL_CLOCK_START });
    const stored = storedOrderOf(record!);
    return snapshotAt(stored, MANUAL_CLOCK_START);
}

/** The demo order's restaurant, which a rating's food score goes to. */
export const DEMO_SNAPSHOT = demoSnapshot();

/**
 * The demo order under another ID with a status, as of the manual clock's start: in progress, it
 * should arrive in 30 minutes; accepted, it takes 15 minutes; declined, the kitchen is busy.
 */
export function snapshotOf(
    id: string,
    status: OrderStatus,
    now = MANUAL_CLOCK_START,
): IOrderSnapshot {
    const demo = DEMO_SNAPSHOT.order;
    const orderId = toOrderId(id);
    const order = Order.create({
        id: orderId,
        number: demo.number,
        customerId: demo.customerId,
        restaurantId: demo.restaurantId,
        restaurantName: demo.restaurantName,
        lines: demo.lines,
        prices: demo.prices,
        payWith: demo.payWith,
        noteForRestaurant: demo.noteForRestaurant,
        deliveryAddress: demo.deliveryAddress,
        placedAt: demo.placedAt,
    });
    const placed: IStatusChange = { status: OrderStatus.AwaitingAcceptance, at: demo.placedAt };
    const changed: IStatusChange = { status, at: now };
    const statusChanges =
        status === OrderStatus.AwaitingAcceptance ? List.of(placed) : List.of(placed, changed);
    const isAccepted =
        status !== OrderStatus.AwaitingAcceptance && status !== OrderStatus.Declined;
    const untilArrival = Duration.ofMinutes(ARRIVAL_MINUTES);
    const arrival = now.plus(untilArrival);
    const preparation = Duration.ofMinutes(PREPARATION_MINUTES);
    const version = OrderVersion.create({
        orderId,
        statusChanges,
        preparationTime: isAccepted ? preparation : null,
        declineReason: status === OrderStatus.Declined ? DeclineReason.KitchenBusy : null,
        cancelledBy: null,
        estimatedDeliveryAt: isActiveStatus(status) ? arrival : null,
    });
    return { order, version };
}

/**
 * The orders backend for tests: it gives the snapshots it is given, or the failure set for an
 * order, and tells its watchers of the changes a test sends. It does nothing else.
 */
export class StubOrdersApi extends OrdersApi {
    private readonly snapshots = new Map<OrderId, IOrderSnapshot>();
    private readonly failures = new Map<OrderId, ReadOrderFailure>();
    private listeners: readonly ((change: IOrderChange) => void)[] = [];

    /** How many are watching the orders. */
    get watcherCount(): number {
        return this.listeners.length;
    }

    /** Gives a snapshot for its order from now on. */
    has(snapshot: IOrderSnapshot): this {
        this.snapshots.set(snapshot.order.id, snapshot);
        this.failures.delete(snapshot.order.id);
        return this;
    }

    /** Fails reading an order from now on. */
    failsFor(orderId: OrderId, code: ReadOrderFailure): this {
        this.failures.set(orderId, code);
        return this;
    }

    /** Tells the watchers an order changed. */
    tell(snapshot: IOrderSnapshot, at: Instant, isCatchUp = false): void {
        const status = snapshot.version.status();
        const change: IOrderChange = { status, at, isCatchUp, snapshot };
        this.listeners.forEach((listener) => {
            listener(change);
        });
    }

    quote(): Promise<Result<OrderQuote, QuoteFailure>> {
        return notUsed();
    }

    placeOrder(): Promise<Result<IOrderSnapshot, PlaceOrderFailure>> {
        return notUsed();
    }

    cancelOrder(): Promise<Result<IOrderSnapshot, CancelOrderFailure>> {
        return notUsed();
    }

    getOrder(orderId: OrderId): Promise<Result<IOrderSnapshot, ReadOrderFailure>> {
        const result = this.lookUp(orderId);
        return Promise.resolve(result);
    }

    listOrders(): Promise<Result<IOrderPage, ReadOrderFailure>> {
        return notUsed();
    }

    watchOrders(listener: (change: IOrderChange) => void): ISubscription {
        this.listeners = [...this.listeners, listener];
        return {
            stop: (): void => {
                this.listeners = this.listeners.filter((known) => known !== listener);
            },
        };
    }

    private lookUp(orderId: OrderId): Result<IOrderSnapshot, ReadOrderFailure> {
        const failure = this.failures.get(orderId);
        if (failure !== undefined) {
            return fail(failure);
        }
        const snapshot = this.snapshots.get(orderId);
        return snapshot === undefined ? fail('order.notFound') : succeed(snapshot);
    }
}
