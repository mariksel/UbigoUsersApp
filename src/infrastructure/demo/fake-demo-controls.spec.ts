import { describe, expect, it, vi } from 'vitest';

import type { DemoOutcome } from '../../application-core/demo/demo-outcome';
import type { IOrderSnapshot } from '../../application-core/orders/order-snapshot';
import { ClockSpeed } from '../../application-core/system/time/clock-speed';
import { SignInCode } from '../../domain/account/sign-in-code';
import { toOrderId } from '../../domain/system/ids/order-id';
import { succeed } from '../../domain/system/results/result';
import { testFakeBackend } from '../system/fake-backend/fake-backend.testing';
import { noteV1, notesStore } from '../system/fake-backend/store-definition.testing';
import { SimulatedClock } from '../system/time/simulated-clock';
import type { DemoAccountHooks } from './demo-account-hooks';
import type { DemoCartHooks } from './demo-cart-hooks';
import type { DemoOrderHooks } from './demo-order-hooks';
import type { DemoSupportHooks } from './demo-support-hooks';
import type { DemoTrackingHooks } from './demo-tracking-hooks';
import { FakeDemoControls } from './fake-demo-controls';

const ORDER = toOrderId('order-1');
const DONE: DemoOutcome = succeed(undefined);
const NOTES = notesStore();
const CODE = SignInCode.create({ digits: '482913' });
const SNAPSHOT = { order: {}, version: {} } as unknown as IOrderSnapshot;

/** Demo hooks that record each call and report it done. */
function recordingHooks(): {
    orders: DemoOrderHooks;
    tracking: DemoTrackingHooks;
    support: DemoSupportHooks;
    account: DemoAccountHooks;
    cart: DemoCartHooks;
} {
    const done = (): Promise<DemoOutcome> => Promise.resolve(DONE);
    return {
        orders: {
            ordersInProgress: vi.fn(() => Promise.resolve([SNAPSHOT])),
            advanceOrder: vi.fn(done),
            cancelAsSupport: vi.fn(done),
            declineNextOrder: vi.fn(done),
            placeSampleOrder: vi.fn(done),
        },
        tracking: { moveDriverOn: vi.fn(done) },
        support: { sendReplyNow: vi.fn(done) },
        account: {
            lastSmsCode: vi.fn(() => CODE),
            signInAsDemoCustomer: vi.fn(done),
            endSession: vi.fn(done),
        },
        cart: { fillSampleCart: vi.fn(done), emptyCart: vi.fn(done) },
    };
}

/** Demo controls over fresh storage, with recording hooks. */
function testControls(): ReturnType<typeof testFakeBackend> &
    ReturnType<typeof recordingHooks> & { clock: SimulatedClock; controls: FakeDemoControls } {
    const test = testFakeBackend();
    const clock = new SimulatedClock(test.deviceTime, test.backend);
    const hooks = recordingHooks();
    const controls = new FakeDemoControls({ backend: test.backend, clock, ...hooks });
    return { ...test, ...hooks, clock, controls };
}

describe('the fake demo controls', () => {
    it('reset the demo data through System, back to the sample data', async () => {
        const { controls, backend } = testControls();
        const notes = backend.store(NOTES);
        const added = noteV1('added', 'gone after reset');
        await notes.put(added);

        await controls.resetDemoData();
        const records = await notes.getAll();

        expect(records).toEqual([noteV1('seeded', 'sample')]);
    });

    it('set the clock speed, and the clock back to 1× on reset', async () => {
        const { controls, clock } = testControls();

        await controls.setClockSpeed(ClockSpeed.Ten);
        const speed = controls.clockSpeed();
        await controls.resetDemoData();
        const afterReset = controls.clockSpeed();

        expect(speed).toBe(ClockSpeed.Ten);
        expect(clock.speed).toBe(ClockSpeed.One);
        expect(afterReset).toBe(ClockSpeed.One);
    });

    it('make the next backend call fail through System', () => {
        const { controls, backend } = testControls();

        controls.failNextCall();

        const isFailing = controls.isNextCallFailing();
        const failure = backend.takeNetworkFailure();
        expect(isFailing).toBe(true);
        expect(failure?.code).toBe('network.unavailable');
    });

    it('list the orders in progress from the Orders fake', async () => {
        const { controls } = testControls();

        const orders = await controls.ordersInProgress();

        expect(orders).toEqual([SNAPSHOT]);
    });

    it.each([
        ['advanceOrder', 'orders', 'advanceOrder'],
        ['cancelAsSupport', 'orders', 'cancelAsSupport'],
        ['moveDriverOn', 'tracking', 'moveDriverOn'],
    ] as const)('%s acts on the chosen order through the %s fake', async (control, part, hook) => {
        const test = testControls();
        const hooks = test[part] as unknown as Record<string, unknown>;

        const outcome = await test.controls[control](ORDER);

        expect(outcome).toBe(DONE);
        expect(hooks[hook]).toHaveBeenCalledWith(ORDER);
    });

    it.each([
        ['declineNextOrder', 'orders', 'declineNextOrder'],
        ['sendSupportReplyNow', 'support', 'sendReplyNow'],
        ['endSession', 'account', 'endSession'],
        ['placeSampleOrder', 'orders', 'placeSampleOrder'],
        ['signInAsDemoCustomer', 'account', 'signInAsDemoCustomer'],
        ['fillSampleCart', 'cart', 'fillSampleCart'],
        ['emptyCart', 'cart', 'emptyCart'],
    ] as const)('%s acts through the %s fake', async (control, part, hook) => {
        const test = testControls();
        const hooks = test[part] as unknown as Record<string, unknown>;

        const outcome = await test.controls[control]();

        expect(outcome).toBe(DONE);
        expect(hooks[hook]).toHaveBeenCalledOnce();
    });

    it('show the last SMS code from the Account fakes', () => {
        const { controls } = testControls();

        const code = controls.lastSmsCode();

        expect(code).toBe(CODE);
    });
});
