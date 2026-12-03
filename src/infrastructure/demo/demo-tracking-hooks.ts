import type { DemoOutcome } from '../../application-core/demo/demo-outcome';
import type { OrderId } from '../../domain/system/ids/order-id';

/**
 * What the demo controls need of the Tracking fake, which the TrackingApi port does not have. The
 * composition root binds it to the Tracking fake.
 */
export abstract class DemoTrackingHooks {
    /** Moves an order's driver to the next stop, which moves the order to its next step. */
    abstract moveDriverOn(orderId: OrderId): Promise<DemoOutcome>;
}
