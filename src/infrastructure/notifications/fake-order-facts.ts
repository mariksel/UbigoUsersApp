import type { Clock } from '../../application-core/system/time/clock';
import type { OrderId } from '../../domain/system/ids/order-id';
import type { FakeDeliveryPartsApi } from '../orders/fake-delivery-parts-api';
import type { IStoredPart } from '../orders/stored-delivery';
import type { FakeOrdersApi } from '../orders/fake-orders-api';
import { ORDER_EXTRAS_STORE } from '../orders/order-extras-store';
import { orderExtrasOf } from '../orders/persisted-order-extras';
import type { FakeStore } from '../system/fake-backend/fake-store';
import type { IndexedDbFakeBackendData } from '../system/fake-backend/indexed-db-fake-backend-data';
import type { IPersistedOrderExtras } from '../orders/persisted-order-extras';
import type { IDeclinedPart } from './notification-rules';

/**
 * What the fake push service reads of an order besides its change, as the backend knows it when
 * it pushes: whether it is scheduled, the parts its restaurants declined, and its restaurant's
 * name. It reads the Orders fake's state directly, as the backend would, so it never asks the
 * "fail the next call" switch, which stands for the app's own calls.
 */
export class FakeOrderFacts {
    private readonly extras: FakeStore<IPersistedOrderExtras>;

    constructor(
        backend: IndexedDbFakeBackendData,
        private readonly orders: FakeOrdersApi,
        private readonly parts: FakeDeliveryPartsApi,
        private readonly clock: Clock,
    ) {
        this.extras = backend.store(ORDER_EXTRAS_STORE);
    }

    /** Whether an order was placed for a slot later the same day (FND-73). */
    async isScheduled(orderId: OrderId): Promise<boolean> {
        const record = await this.extras.get(orderId);
        const extras = orderExtrasOf(record);
        return extras.arrangements.isScheduled();
    }

    /**
     * The parts of a delivery from several restaurants that their restaurants have declined by
     * now (FND-59); none for an order from one restaurant, or one not found, and none once every
     * part has dropped, since the order then ends as declined and that is told instead (FND-100).
     */
    async declinedParts(orderId: OrderId): Promise<readonly IDeclinedPart[]> {
        const hasParts = await this.parts.hasOwnRoute(orderId);
        const stored = hasParts ? await this.orders.storedOrder(orderId) : undefined;
        if (stored === undefined) {
            return [];
        }
        const delivery = await this.parts.deliveryOf(stored);
        const now = this.clock.now();
        const hasDropped = ({ declineReason, answerAt, cancelledAt }: IStoredPart): boolean =>
            (declineReason !== null && !answerAt.isAfter(now)) || cancelledAt !== null;
        if (delivery.parts.every(hasDropped)) {
            return [];
        }
        return delivery.parts.flatMap((kept, index): readonly IDeclinedPart[] => {
            const { declineReason, answerAt, cancelledAt } = kept;
            const hasDeclined =
                declineReason !== null && cancelledAt === null && !answerAt.isAfter(now);
            if (!hasDeclined) {
                return [];
            }
            const part: IDeclinedPart = {
                orderId,
                index,
                restaurantName: kept.part.restaurantName,
                reason: declineReason,
                answeredAt: answerAt,
            };
            return [part];
        });
    }

    /** The name of an order's restaurant, or null for an order not found. */
    async restaurantNameOf(orderId: OrderId): Promise<string | null> {
        const stored = await this.orders.storedOrder(orderId);
        return stored?.order.restaurantName ?? null;
    }
}
