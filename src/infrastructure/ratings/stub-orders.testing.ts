import { List } from 'immutable';

import type { IDeliveryParts, IPartSnapshot } from '../../application-core/orders/delivery-parts';
import { DeliveryPartsApi } from '../../application-core/orders/delivery-parts-api';
import type { IOrderArrangementsDetails } from '../../application-core/orders/order-arrangements-details';
import { OrderArrangementsApi } from '../../application-core/orders/order-arrangements-api';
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
import { CancelledBy } from '../../domain/orders/cancelled-by';
import { DeclineReason } from '../../domain/orders/decline-reason';
import { IdCheck } from '../../domain/orders/id-check';
import { Order } from '../../domain/orders/order';
import { OrderArrangements } from '../../domain/orders/order-arrangements';
import type { OrderQuote } from '../../domain/orders/order-quote';
import { OrderStatus, isActiveStatus } from '../../domain/orders/order-status';
import { OrderVersion } from '../../domain/orders/order-version';
import { DeliveryPart } from '../../domain/orders/parts/delivery-part';
import { PartStatus } from '../../domain/orders/parts/part-status';
import { PartVersion } from '../../domain/orders/parts/part-version';
import { Fulfilment } from '../../domain/orders/pricing/fulfilment';
import type { IStatusChange } from '../../domain/orders/status-change';
import type { OrderId } from '../../domain/system/ids/order-id';
import type { RestaurantId } from '../../domain/system/ids/restaurant-id';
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

/** One restaurant's part of a stub order: the restaurant, and where its part ended. */
export interface IStubPart {
    /** The restaurant the part is from. */
    readonly restaurantId: RestaurantId;
    /**
     * Its status: picked up when it went ahead, or declined or cancelled; null for Ubigo's
     * products, whose part has no status of its own (U217).
     */
    readonly status: PartStatus | null;
}

/** A part of an order as the backend gives it: the order's lines, from the stub's restaurant. */
function partSnapshotOf(order: Order, stub: IStubPart): IPartSnapshot {
    const { restaurantId, status } = stub;
    const part = DeliveryPart.create({
        restaurantId,
        restaurantName: order.restaurantName,
        position: order.deliveryAddress.position,
        lines: order.lines,
        addedAt: null,
    });
    if (status === null) {
        return { part, version: null };
    }
    const isAccepted = status === PartStatus.Preparing || status === PartStatus.PickedUp;
    const preparation = Duration.ofMinutes(PREPARATION_MINUTES);
    const version = PartVersion.create({
        restaurantId,
        status,
        preparationTime: isAccepted ? preparation : null,
        declineReason: status === PartStatus.Declined ? DeclineReason.KitchenBusy : null,
        cancelledBy: status === PartStatus.Cancelled ? CancelledBy.Customer : null,
        readyAt: null,
    });
    return { part, version };
}

/**
 * The deliveries backend for tests: an order's parts as a test sets them, or one picked-up part
 * from the order's own restaurant, reading the order from the orders stub, whose failures it
 * passes on. It does nothing else.
 */
export class StubDeliveryPartsApi extends DeliveryPartsApi {
    private readonly parts = new Map<OrderId, readonly IStubPart[]>();

    constructor(private readonly orders: OrdersApi) {
        super();
    }

    /** Gives an order these parts from now on, in the order placed. */
    hasParts(orderId: OrderId, parts: readonly IStubPart[]): this {
        this.parts.set(orderId, parts);
        return this;
    }

    placeDelivery(): Promise<never> {
        return notUsed();
    }

    async getDeliveryParts(orderId: OrderId): Promise<Result<IDeliveryParts, ReadOrderFailure>> {
        const lookup = await this.orders.getOrder(orderId);
        if (!lookup.isOk) {
            return lookup;
        }
        const { order } = lookup.value;
        const own: IStubPart = { restaurantId: order.restaurantId, status: PartStatus.PickedUp };
        const given = this.parts.get(orderId) ?? [own];
        const parts = given.map((stub) => partSnapshotOf(order, stub));
        return succeed({
            orderId,
            parts,
            stopOrder: [],
            prices: order.prices,
            estimatedDeliveryAt: null,
            asOf: MANUAL_CLOCK_START,
        });
    }

    getGroupOrderProgress(): Promise<never> {
        return notUsed();
    }

    cancelPart(): Promise<never> {
        return notUsed();
    }

    quoteAddOn(): Promise<never> {
        return notUsed();
    }

    addToDelivery(): Promise<never> {
        return notUsed();
    }
}

/**
 * The arrangements backend for tests: every order delivered as soon as possible, unless a test
 * says it was picked up, reading the order from the orders stub, whose failures it passes on.
 * It does nothing else.
 */
export class StubOrderArrangementsApi extends OrderArrangementsApi {
    private readonly pickups = new Set<OrderId>();

    constructor(private readonly orders: OrdersApi) {
        super();
    }

    /** Makes an order one the customer picked up, from now on. */
    pickedUp(orderId: OrderId): this {
        this.pickups.add(orderId);
        return this;
    }

    offeredSlots(): Promise<never> {
        return notUsed();
    }

    leaveAtDoorDefault(): Promise<never> {
        return notUsed();
    }

    async getArrangements(
        orderId: OrderId,
    ): Promise<Result<IOrderArrangementsDetails, ReadOrderFailure>> {
        const lookup = await this.orders.getOrder(orderId);
        if (!lookup.isOk) {
            return lookup;
        }
        const fulfilment = this.pickups.has(orderId) ? Fulfilment.Pickup : Fulfilment.Delivery;
        const arrangements = OrderArrangements.create({
            fulfilment,
            slot: null,
            isLeftAtDoor: false,
            isAgeConfirmed: false,
        });
        return succeed({
            arrangements,
            pickup: null,
            idCheck: IdCheck.NotNeeded,
            withheldLines: List(),
        });
    }
}
