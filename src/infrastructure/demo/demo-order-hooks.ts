import type { DemoOutcome } from '../../application-core/demo/demo-outcome';
import type { IOrderSnapshot } from '../../application-core/orders/order-snapshot';
import type { OrderId } from '../../domain/system/ids/order-id';

/**
 * What the demo controls need of the Orders fake: controls the backend's API does not have, so
 * they are not on the OrdersApi port. The composition root binds it to the Orders fake. None of
 * these calls asks the "fail the next call" switch, so a control never uses up a failure meant for
 * the screens.
 */
export abstract class DemoOrderHooks {
    /** The signed-in customer's orders in progress. */
    abstract ordersInProgress(): Promise<readonly IOrderSnapshot[]>;

    /**
     * Moves an order to its next status now (FND-47), bringing any earlier steps with it, such as
     * assigning the driver.
     */
    abstract advanceOrder(orderId: OrderId): Promise<DemoOutcome>;

    /**
     * Places the mockups' sample order for the signed-in customer, from Pizzeria Vesa to the demo
     * Home address, paid in cash; `session.ended` when no one is signed in.
     */
    abstract placeSampleOrder(): Promise<DemoOutcome>;

    /** Cancels an order in `preparing` or `onTheWay`, "Cancelled by support". */
    abstract cancelAsSupport(orderId: OrderId): Promise<DemoOutcome>;

    /** Makes the next order placed be declined, "An item you ordered is no longer available". */
    abstract declineNextOrder(): Promise<DemoOutcome>;
}
