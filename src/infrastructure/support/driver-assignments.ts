import type { CustomerId } from '../../domain/account/customer-id';
import { OrderStatus } from '../../domain/orders/order-status';
import type { OrderId } from '../../domain/system/ids/order-id';
import type { Instant } from '../../domain/system/time/instant';
import type { FakeDeliveryPartsApi } from '../orders/fake-delivery-parts-api';
import { versionAt } from '../orders/order-snapshots';
import { ORDERS_STORE } from '../orders/orders-store';
import type { IStoredOrder } from '../orders/persisted-order';
import { storedOrderOf } from '../orders/persisted-order';
import type { IndexedDbFakeBackendData } from '../system/fake-backend/indexed-db-fake-backend-data';

/** A delivery's driver as the fake driver's script follows them (FND-100, U206). */
export interface IDriverRoute {
    /** The order they bring. */
    readonly orderId: OrderId;
    /** When they are assigned, which opens the chat with them. */
    readonly assignedAt: Instant;
    /** When they pick up the first restaurant's food, and write "On my way". */
    readonly firstPickUpAt: Instant;
    /** When they arrive at the customer, and write "I am outside". */
    readonly arrivesAt: Instant;
    /** When the order ended without delivery, declined or cancelled, by now; else undefined. */
    readonly endedUndeliveredAt: Instant | undefined;
}

/** When the fake backend assigns an order's driver, which opens the chat with them (FND-100). */
export interface IDriverAssignments {
    /** When the order's driver is assigned, as planned; undefined for no such delivery. */
    driverAssignedAt(orderId: OrderId): Promise<Instant | undefined>;
    /** The drivers of a customer's deliveries as at a moment, one for each delivery. */
    routesOf(customerId: CustomerId, now: Instant): Promise<readonly IDriverRoute[]>;
}

/**
 * Drivers' assignments as Orders' fakes plan them: from an order's delivery plan, or none for a
 * pickup order, which has no driver (FND-74). One driver brings a combined delivery, so it has
 * one route (U206). It reads the `orders` store as the backend does, so it never fails as a
 * call from the app can.
 */
export class OrdersDriverAssignments implements IDriverAssignments {
    constructor(
        private readonly backend: IndexedDbFakeBackendData,
        private readonly deliveries: Pick<FakeDeliveryPartsApi, 'deliveryOf'>,
    ) {}

    async driverAssignedAt(orderId: OrderId): Promise<Instant | undefined> {
        const persisted = await this.backend.store(ORDERS_STORE).get(orderId);
        if (persisted === undefined) {
            return undefined;
        }
        const stored = storedOrderOf(persisted);
        if (stored.timeline.pickup !== null) {
            return undefined;
        }
        const delivery = await this.deliveries.deliveryOf(stored);
        return delivery.plan.driverAssignedAt;
    }

    async routesOf(customerId: CustomerId, now: Instant): Promise<readonly IDriverRoute[]> {
        const records = await this.backend.store(ORDERS_STORE).getAll();
        const delivered = records
            .filter((record) => record.customerId === customerId)
            .map(storedOrderOf)
            .filter((stored) => stored.timeline.pickup === null);
        const routes = delivered.map((stored) => this.routeOf(stored, now));
        return Promise.all(routes);
    }

    private async routeOf(stored: IStoredOrder, now: Instant): Promise<IDriverRoute> {
        const { plan } = await this.deliveries.deliveryOf(stored);
        const version = versionAt(stored, now);
        const firstStop = plan.stops[0];
        return {
            orderId: stored.order.id,
            assignedAt: plan.driverAssignedAt,
            firstPickUpAt: firstStop?.pickUpAt ?? plan.driverAssignedAt,
            arrivesAt: plan.deliveredAt,
            endedUndeliveredAt:
                version.changedTo(OrderStatus.Declined) ??
                version.changedTo(OrderStatus.Cancelled),
        };
    }
}
