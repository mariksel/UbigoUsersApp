import type { Provider } from '@angular/core';

import type { IOrderChange } from '../../application-core/orders/order-change';
import type { IOrderPage, IOrderPageRequest } from '../../application-core/orders/order-page';
import type { IOrderSnapshot } from '../../application-core/orders/order-snapshot';
import type {
    CancelOrderFailure,
    PlaceOrderFailure,
    QuoteFailure,
    ReadOrderFailure,
} from '../../application-core/orders/orders-api';
import { OrdersApi } from '../../application-core/orders/orders-api';
import type { ISubscription } from '../../application-core/system/subscription';
import type { OrderQuote } from '../../domain/orders/order-quote';
import { OrderFailure } from '../../domain/orders/order-failure';
import type { OrderId } from '../../domain/system/ids/order-id';
import { toCount } from '../../domain/system/math/math';
import type { Result } from '../../domain/system/results/result';
import { fail, succeed } from '../../domain/system/results/result';

/**
 * The Orders backend for UI tests: it reads the orders it is given, active first as the backend
 * lists them, or fails every read with the failure set; it calls the watchers back when told.
 */
export class StubOrdersApi extends OrdersApi {
    private listeners: readonly ((change: IOrderChange) => void)[] = [];
    /** What every read fails with; undefined to answer. */
    failure: ReadOrderFailure | undefined = undefined;
    /** How many times the list was read. */
    listCount = 0;

    /** How many watchers are listening. */
    get watcherCount(): number {
        return this.listeners.length;
    }

    constructor(private readonly snapshots: readonly IOrderSnapshot[] = []) {
        super();
    }

    quote(): Promise<Result<OrderQuote, QuoteFailure>> {
        const notUsed = new Error('Not used by these screens.');
        return Promise.reject(notUsed);
    }

    placeOrder(): Promise<Result<IOrderSnapshot, PlaceOrderFailure>> {
        const notUsed = new Error('Not used by these screens.');
        return Promise.reject(notUsed);
    }

    cancelOrder(): Promise<Result<IOrderSnapshot, CancelOrderFailure>> {
        const notUsed = new Error('Not used by these screens.');
        return Promise.reject(notUsed);
    }

    getOrder(orderId: OrderId): Promise<Result<IOrderSnapshot, ReadOrderFailure>> {
        const found = this.snapshots.find((snapshot) => snapshot.order.id === orderId);
        const read = this.readOf(found);
        return Promise.resolve(read);
    }

    listOrders(request: IOrderPageRequest): Promise<Result<IOrderPage, ReadOrderFailure>> {
        this.listCount += 1;
        if (this.failure !== undefined) {
            const failed = fail(this.failure);
            return Promise.resolve(failed);
        }
        const active = this.snapshots.filter((snapshot) => snapshot.version.isActive());
        const past = this.snapshots.filter((snapshot) => !snapshot.version.isActive());
        const start = (request.pageNumber - 1) * request.pageSize;
        const items = [...active, ...past].slice(start, start + request.pageSize);
        const page: IOrderPage = {
            items,
            pageNumber: request.pageNumber,
            pageSize: request.pageSize,
            totalCount: toCount(this.snapshots.length),
        };
        const read = succeed(page);
        return Promise.resolve(read);
    }

    watchOrders(listener: (change: IOrderChange) => void): ISubscription {
        this.listeners = [...this.listeners, listener];
        return {
            stop: (): void => {
                this.listeners = this.listeners.filter((known) => known !== listener);
            },
        };
    }

    /** Tells the watchers of a change to an order. */
    emit(snapshot: IOrderSnapshot): void {
        const change: IOrderChange = {
            status: snapshot.version.status(),
            at: snapshot.order.placedAt,
            isCatchUp: false,
            snapshot,
        };
        this.listeners.forEach((listener) => {
            listener(change);
        });
    }

    private readOf(found: IOrderSnapshot | undefined): Result<IOrderSnapshot, ReadOrderFailure> {
        if (this.failure !== undefined) {
            return fail(this.failure);
        }
        return found === undefined ? fail(OrderFailure.NotFound) : succeed(found);
    }
}

/** What a screen test needs for the order screens: an Orders backend with no orders. */
export const ORDER_SCREEN_PROVIDERS: readonly Provider[] = [
    { provide: OrdersApi, useFactory: (): OrdersApi => new StubOrdersApi() },
];
