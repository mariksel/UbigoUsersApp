import type { OrderId } from '../../domain/system/ids/order-id';
import type { Instant } from '../../domain/system/time/instant';
import type { FakeOrdersApi } from '../orders/fake-orders-api';

/** The latest delivery estimate a customer was given for an order (FND-100). */
export interface ILatestEstimates {
    /** The order's latest estimate; undefined for no such order. */
    latestEstimateOf(orderId: OrderId): Promise<Instant | undefined>;
}

/**
 * The latest estimates as Orders' fakes give them: an order's planned delivery time, which every
 * estimate of it shows, revised as its plan changes, but not by a delay Demo made.
 */
export class OrdersLatestEstimates implements ILatestEstimates {
    constructor(private readonly orders: Pick<FakeOrdersApi, 'latestEstimateOf'>) {}

    latestEstimateOf(orderId: OrderId): Promise<Instant | undefined> {
        return this.orders.latestEstimateOf(orderId);
    }
}
