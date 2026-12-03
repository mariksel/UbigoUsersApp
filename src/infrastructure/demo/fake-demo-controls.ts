import { DemoControls } from '../../application-core/demo/demo-controls';
import type { DemoOutcome } from '../../application-core/demo/demo-outcome';
import type { IOrderSnapshot } from '../../application-core/orders/order-snapshot';
import type { ClockSpeed } from '../../application-core/system/time/clock-speed';
import type { SignInCode } from '../../domain/account/sign-in-code';
import type { OrderId } from '../../domain/system/ids/order-id';
import type { IndexedDbFakeBackendData } from '../system/fake-backend/indexed-db-fake-backend-data';
import type { SimulatedClock } from '../system/time/simulated-clock';
import type { DemoAccountHooks } from './demo-account-hooks';
import type { DemoCartHooks } from './demo-cart-hooks';
import type { DemoOrderHooks } from './demo-order-hooks';
import type { DemoSupportHooks } from './demo-support-hooks';
import type { DemoTrackingHooks } from './demo-tracking-hooks';

/** What the demo controls act on. */
export interface IDemoParts {
    /** System's fake backend: reset, and the "fail the next call" switch. */
    readonly backend: IndexedDbFakeBackendData;
    /** System's simulated clock, whose speed the controls set. */
    readonly clock: SimulatedClock;
    /** The Orders fake's demo hooks. */
    readonly orders: DemoOrderHooks;
    /** The Tracking fake's demo hooks. */
    readonly tracking: DemoTrackingHooks;
    /** The Support fake's demo hooks. */
    readonly support: DemoSupportHooks;
    /** The Account fakes' demo hooks. */
    readonly account: DemoAccountHooks;
    /** The device cart's demo hooks, bound by the composition root, as Demo may not use Cart. */
    readonly cart: DemoCartHooks;
}

/**
 * The demo controls on the fakes (docs/design/modules/demo.md): reset and "fail the next call"
 * through System's fake backend, which reaches every fake; the clock's speed on System's simulated
 * clock; the rest through each module's demo hooks, and the device cart's.
 */
export class FakeDemoControls extends DemoControls {
    constructor(private readonly parts: IDemoParts) {
        super();
    }

    resetDemoData(): Promise<void> {
        return this.parts.backend.reset();
    }

    clockSpeed(): ClockSpeed {
        return this.parts.clock.speed;
    }

    setClockSpeed(speed: ClockSpeed): Promise<void> {
        return this.parts.clock.setSpeed(speed);
    }

    ordersInProgress(): Promise<readonly IOrderSnapshot[]> {
        return this.parts.orders.ordersInProgress();
    }

    advanceOrder(orderId: OrderId): Promise<DemoOutcome> {
        return this.parts.orders.advanceOrder(orderId);
    }

    placeSampleOrder(): Promise<DemoOutcome> {
        return this.parts.orders.placeSampleOrder();
    }

    cancelAsSupport(orderId: OrderId): Promise<DemoOutcome> {
        return this.parts.orders.cancelAsSupport(orderId);
    }

    declineNextOrder(): Promise<DemoOutcome> {
        return this.parts.orders.declineNextOrder();
    }

    moveDriverOn(orderId: OrderId): Promise<DemoOutcome> {
        return this.parts.tracking.moveDriverOn(orderId);
    }

    sendSupportReplyNow(): Promise<DemoOutcome> {
        return this.parts.support.sendReplyNow();
    }

    lastSmsCode(): SignInCode | undefined {
        return this.parts.account.lastSmsCode();
    }

    signInAsDemoCustomer(): Promise<DemoOutcome> {
        return this.parts.account.signInAsDemoCustomer();
    }

    endSession(): Promise<DemoOutcome> {
        return this.parts.account.endSession();
    }

    fillSampleCart(): Promise<DemoOutcome> {
        return this.parts.cart.fillSampleCart();
    }

    emptyCart(): Promise<DemoOutcome> {
        return this.parts.cart.emptyCart();
    }

    failNextCall(): void {
        this.parts.backend.failNextCall();
    }

    isNextCallFailing(): boolean {
        return this.parts.backend.isNextCallFailing();
    }
}
