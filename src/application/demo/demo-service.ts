import type { DemoControls } from '../../application-core/demo/demo-controls';
import type { DemoOutcome } from '../../application-core/demo/demo-outcome';
import type { IOrderSnapshot } from '../../application-core/orders/order-snapshot';
import type { ClockSpeed } from '../../application-core/system/time/clock-speed';
import type { SignInCode } from '../../domain/account/sign-in-code';
import type { OrderId } from '../../domain/system/ids/order-id';

/** The newest order first. */
const byNewest = (first: IOrderSnapshot, second: IOrderSnapshot): number =>
    second.order.placedAt.epochMilliseconds - first.order.placedAt.epochMilliseconds;

/**
 * The demo controls' use cases (docs/design/modules/demo.md): each control, on the DemoControls
 * port. The page calls it; it exists only while the fakes are bound.
 */
export class DemoService {
    constructor(private readonly controls: DemoControls) {}

    /** Restores the sample data and the device data, and sets the clock back to real time. */
    resetDemoData(): Promise<void> {
        return this.controls.resetDemoData();
    }

    /** How fast the simulated clock runs. */
    clockSpeed(): ClockSpeed {
        return this.controls.clockSpeed();
    }

    /** Runs the simulated clock at a speed. */
    setClockSpeed(speed: ClockSpeed): Promise<void> {
        return this.controls.setClockSpeed(speed);
    }

    /** The orders the order controls can act on: those in progress, the newest first. */
    async ordersInProgress(): Promise<readonly IOrderSnapshot[]> {
        const orders = await this.controls.ordersInProgress();
        const active = orders.filter((snapshot) => snapshot.version.isActive());
        return active.toSorted(byNewest);
    }

    /** Moves an order to its next status now (FND-47). */
    advanceOrder(orderId: OrderId): Promise<DemoOutcome> {
        return this.controls.advanceOrder(orderId);
    }

    /** Cancels an accepted order as support would. */
    cancelAsSupport(orderId: OrderId): Promise<DemoOutcome> {
        return this.controls.cancelAsSupport(orderId);
    }

    /** Makes the next order placed be declined. */
    declineNextOrder(): Promise<DemoOutcome> {
        return this.controls.declineNextOrder();
    }

    /** Moves an order's driver to the next stop. */
    moveDriverOn(orderId: OrderId): Promise<DemoOutcome> {
        return this.controls.moveDriverOn(orderId);
    }

    /** Delivers the pending support reply now. */
    sendSupportReplyNow(): Promise<DemoOutcome> {
        return this.controls.sendSupportReplyNow();
    }

    /** The last SMS code, to show again. */
    lastSmsCode(): SignInCode | undefined {
        return this.controls.lastSmsCode();
    }

    /** Signs the customer out as an expired session would. */
    endSession(): Promise<DemoOutcome> {
        return this.controls.endSession();
    }

    /** Makes the next backend call fail. */
    failNextCall(): void {
        this.controls.failNextCall();
    }

    /** Whether the next backend call will fail. */
    isNextCallFailing(): boolean {
        return this.controls.isNextCallFailing();
    }
}
