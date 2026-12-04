import type { SignInCode } from '../../domain/account/sign-in-code';
import type { OrderId } from '../../domain/system/ids/order-id';
import type { IOrderSnapshot } from '../orders/order-snapshot';
import type { ClockSpeed } from '../system/time/clock-speed';
import type { DemoOutcome } from './demo-outcome';

/**
 * The developer controls of the fake backend (docs/design/modules/demo.md,
 * docs/design/integrations/fake-backend.md#developer-controls). It exists only while the fakes
 * are bound. Reset and "fail the next call" go through System's fake backend; the other controls
 * act on the Orders, Tracking, Support and Account fakes, and on the cart kept on the device. The
 * fake is `FakeDemoControls`.
 */
export abstract class DemoControls {
    /**
     * Restores the sample data of every fake, empties the device data, and sets the clock back to
     * the real time at 1×. The page asks for confirmation first, and returns to Home after.
     */
    abstract resetDemoData(): Promise<void>;

    /** How fast the simulated clock runs. */
    abstract clockSpeed(): ClockSpeed;

    /** Runs the simulated clock at a speed, from now, without the time jumping. */
    abstract setClockSpeed(speed: ClockSpeed): Promise<void>;

    /** The signed-in customer's orders in progress, which the order controls act on. */
    abstract ordersInProgress(): Promise<readonly IOrderSnapshot[]>;

    /**
     * Moves an order to its next status now (FND-47), bringing any earlier steps with it, such as
     * assigning the driver.
     */
    abstract advanceOrder(orderId: OrderId): Promise<DemoOutcome>;

    /**
     * Places the mockups' sample order for the signed-in customer: from Pizzeria Vesa, to the
     * demo Home address, paid in cash. It then progresses on the simulated clock. Without a
     * session, `session.ended`.
     */
    abstract placeSampleOrder(): Promise<DemoOutcome>;

    /** Cancels an accepted order, preparing or on the way, as support would. */
    abstract cancelAsSupport(orderId: OrderId): Promise<DemoOutcome>;

    /** Makes the restaurant decline the next order placed. */
    abstract declineNextOrder(): Promise<DemoOutcome>;

    /** Moves an order's driver to the next stop, which moves the order to its next step. */
    abstract moveDriverOn(orderId: OrderId): Promise<DemoOutcome>;

    /** Delivers the support agent's pending auto-reply now. */
    abstract sendSupportReplyNow(): Promise<DemoOutcome>;

    /** The last sign-in code sent by SMS since the app started, or undefined for none. */
    abstract lastSmsCode(): SignInCode | undefined;

    /** Signs the demo customer, whose dummy number ends 0001, in with no SMS code. */
    abstract signInAsDemoCustomer(): Promise<DemoOutcome>;

    /** Signs the customer out, as an expired session would. */
    abstract endSession(): Promise<DemoOutcome>;

    /** Keeps the mockups' sample cart on the device, replacing the cart there. */
    abstract fillSampleCart(): Promise<DemoOutcome>;

    /** Empties the cart kept on the device. */
    abstract emptyCart(): Promise<DemoOutcome>;

    /** Makes the next backend call fail with `network.unavailable`, to see the error screens. */
    abstract failNextCall(): void;

    /** Whether the next backend call will fail. */
    abstract isNextCallFailing(): boolean;
}
