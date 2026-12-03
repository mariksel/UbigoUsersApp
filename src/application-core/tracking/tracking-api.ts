import type { TrackedOrder } from '../../domain/tracking/tracked-order';
import type { OrderId } from '../../domain/system/ids/order-id';
import type { Result } from '../../domain/system/results/result';
import type { ReadOrderFailure } from '../orders/orders-api';
import type { ISubscription } from '../system/subscription';

/** Why an order could not be tracked: as for reading it. */
export type TrackOrderFailure = ReadOrderFailure;

/**
 * The backend's live view of one of the signed-in customer's orders: its status, the driver and
 * where they are, the way ahead, and the estimated arrival (docs/design/modules/tracking.md). The
 * fake is `FakeTrackingApi`, which works the driver out from the order's timeline and the map;
 * the real API is designed with the backend in I04.
 */
export abstract class TrackingApi {
    /** The order as it is now. */
    abstract trackOrder(orderId: OrderId): Promise<Result<TrackedOrder, TrackOrderFailure>>;

    /**
     * Calls back with the order as it is now, then again every few seconds while the driver
     * rides and at each step, until the order ends or the watch is stopped. An order that cannot
     * be read calls back with nothing.
     */
    abstract watchOrder(
        orderId: OrderId,
        listener: (tracked: TrackedOrder) => void,
    ): ISubscription;
}
