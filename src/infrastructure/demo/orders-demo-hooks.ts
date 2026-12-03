import type { DemoOutcome } from '../../application-core/demo/demo-outcome';
import { toDemoOutcome } from '../../application-core/demo/demo-outcome';
import type { IOrderSnapshot } from '../../application-core/orders/order-snapshot';
import type { RandomSource } from '../../application-core/system/randomness/random-source';
import { toCount } from '../../domain/system/math/math';
import type { OrderId } from '../../domain/system/ids/order-id';
import { succeed } from '../../domain/system/results/result';
import type { FakeOrdersApi } from '../orders/fake-orders-api';
import { sampleOrderRequest } from '../orders/sample-order-request';
import type { IndexedDbFakeBackendData } from '../system/fake-backend/indexed-db-fake-backend-data';
import { DemoOrderHooks } from './demo-order-hooks';

/** How many of the customer's orders the demo controls look through for those in progress. */
const PAGE_SIZE = 50;

/**
 * The demo controls' hooks on the Orders fake. Listing the orders goes through the fake's
 * history, which asks the "fail the next call" switch; while it is set, the last list is given
 * again, so the failure stays for the screens. The sample order is placed as the OrdersApi port
 * places one, with a new idempotency key each time, but without asking that switch.
 */
export class OrdersDemoHooks extends DemoOrderHooks {
    private lastListed: readonly IOrderSnapshot[] = [];

    constructor(
        private readonly orders: FakeOrdersApi,
        private readonly backend: IndexedDbFakeBackendData,
        private readonly random: RandomSource,
    ) {
        super();
    }

    async ordersInProgress(): Promise<readonly IOrderSnapshot[]> {
        if (this.backend.isNextCallFailing()) {
            return this.lastListed;
        }
        const pageNumber = toCount(1);
        const pageSize = toCount(PAGE_SIZE);
        const page = await this.orders.listOrders({ pageNumber, pageSize });
        const listed = page.isOk ? page.value.items : [];
        this.lastListed = listed.filter((snapshot) => snapshot.version.isActive());
        return this.lastListed;
    }

    async advanceOrder(orderId: OrderId): Promise<DemoOutcome> {
        const result = await this.orders.advanceOrder(orderId);
        return toDemoOutcome(result);
    }

    async placeSampleOrder(): Promise<DemoOutcome> {
        const idempotencyKey = this.random.newId('IdempotencyKey');
        const request = sampleOrderRequest(idempotencyKey);
        const result = await this.orders.placeOrderWithoutFailure(request);
        return toDemoOutcome(result);
    }

    async cancelAsSupport(orderId: OrderId): Promise<DemoOutcome> {
        const result = await this.orders.cancelAsSupport(orderId);
        return toDemoOutcome(result);
    }

    declineNextOrder(): Promise<DemoOutcome> {
        this.orders.declineNextOrder();
        const done = succeed(undefined);
        return Promise.resolve(done);
    }
}
