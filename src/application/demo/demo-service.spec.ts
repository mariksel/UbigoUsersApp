import type { Mock } from 'vitest';
import { describe, expect, it, vi } from 'vitest';

import type { DemoControls } from '../../application-core/demo/demo-controls';
import type { DemoOutcome } from '../../application-core/demo/demo-outcome';
import type { IOrderSnapshot } from '../../application-core/orders/order-snapshot';
import { ClockSpeed } from '../../application-core/system/time/clock-speed';
import { SignInCode } from '../../domain/account/sign-in-code';
import { toOrderId } from '../../domain/system/ids/order-id';
import { Instant } from '../../domain/system/time/instant';
import { fail, succeed } from '../../domain/system/results/result';
import { DemoService } from './demo-service';

const ORDER = toOrderId('order-1');
const DONE: DemoOutcome = succeed(undefined);
const CODE = SignInCode.create({ digits: '123456' });
const NO_SESSION: DemoOutcome = fail('session.ended');

/** An order snapshot with only what the service reads: when it was placed, and if it is active. */
function snapshot(placedAtMs: number, isActive: boolean): IOrderSnapshot {
    const placedAt = Instant.ofEpochMilliseconds(placedAtMs);
    return {
        order: { placedAt },
        version: { isActive: () => isActive },
    } as unknown as IOrderSnapshot;
}

/** Each control of the port, as a mock that records its calls. */
type RecordedControls = { readonly [Control in keyof DemoControls]: Mock<DemoControls[Control]> };

/** The recorded calls of each control. */
function recordingMocks(orders: readonly IOrderSnapshot[] = []): RecordedControls {
    const done = (): Promise<DemoOutcome> => Promise.resolve(DONE);
    return {
        resetDemoData: vi.fn(() => Promise.resolve()),
        clockSpeed: vi.fn(() => ClockSpeed.Five),
        setClockSpeed: vi.fn(() => Promise.resolve()),
        ordersInProgress: vi.fn(() => Promise.resolve(orders)),
        advanceOrder: vi.fn(done),
        cancelAsSupport: vi.fn(done),
        declineNextOrder: vi.fn(done),
        moveDriverOn: vi.fn(done),
        sendSupportReplyNow: vi.fn(done),
        lastSmsCode: vi.fn(() => CODE),
        endSession: vi.fn(done),
        placeSampleOrder: vi.fn(done),
        signInAsDemoCustomer: vi.fn(done),
        fillSampleCart: vi.fn(done),
        emptyCart: vi.fn(done),
        failNextCall: vi.fn(),
        isNextCallFailing: vi.fn(() => true),
    };
}

/** A service over controls that record each call, with the calls. */
function testService(orders: readonly IOrderSnapshot[] = []): {
    service: DemoService;
    mocks: RecordedControls;
} {
    const mocks = recordingMocks(orders);
    const controls: DemoControls = mocks;
    const service = new DemoService(controls);
    return { service, mocks };
}

describe('the demo service', () => {
    it('lists the orders in progress, the newest first', async () => {
        const older = snapshot(1000, true);
        const ended = snapshot(3000, false);
        const newer = snapshot(2000, true);
        const { service } = testService([older, ended, newer]);

        const orders = await service.ordersInProgress();

        expect(orders).toEqual([newer, older]);
    });

    it.each([['advanceOrder'], ['cancelAsSupport'], ['moveDriverOn']] as const)(
        '%s acts on the chosen order',
        async (control) => {
            const { service, mocks } = testService();

            const outcome = await service[control](ORDER);

            expect(outcome).toBe(DONE);
            expect(mocks[control]).toHaveBeenCalledWith(ORDER);
        },
    );

    it.each([
        ['declineNextOrder'],
        ['sendSupportReplyNow'],
        ['endSession'],
        ['signInAsDemoCustomer'],
        ['fillSampleCart'],
        ['emptyCart'],
    ] as const)('%s acts through the controls', async (control) => {
        const { service, mocks } = testService();

        const outcome = await service[control]();

        expect(outcome).toBe(DONE);
        expect(mocks[control]).toHaveBeenCalledOnce();
    });

    it('places the sample order for whoever is signed in', async () => {
        const { service, mocks } = testService();

        const outcome = await service.placeSampleOrder();

        expect(outcome).toBe(DONE);
        expect(mocks.placeSampleOrder).toHaveBeenCalledOnce();
        expect(mocks.signInAsDemoCustomer).not.toHaveBeenCalled();
    });

    it('signs the demo customer in first when no one is signed in', async () => {
        const { service, mocks } = testService();
        mocks.placeSampleOrder.mockResolvedValueOnce(NO_SESSION);

        const outcome = await service.placeSampleOrder();

        expect(outcome).toBe(DONE);
        expect(mocks.signInAsDemoCustomer).toHaveBeenCalledOnce();
        expect(mocks.placeSampleOrder).toHaveBeenCalledTimes(2);
    });

    it('says why the sample order failed, other than for no session', async () => {
        const { service, mocks } = testService();
        const closed: DemoOutcome = fail('restaurant.closed');
        mocks.placeSampleOrder.mockResolvedValueOnce(closed);

        const outcome = await service.placeSampleOrder();

        expect(outcome).toBe(closed);
        expect(mocks.signInAsDemoCustomer).not.toHaveBeenCalled();
    });

    it('does not place the sample order when the sign-in fails', async () => {
        const { service, mocks } = testService();
        const offline: DemoOutcome = fail('network.unavailable');
        mocks.placeSampleOrder.mockResolvedValueOnce(NO_SESSION);
        mocks.signInAsDemoCustomer.mockResolvedValueOnce(offline);

        const outcome = await service.placeSampleOrder();

        expect(outcome).toBe(offline);
        expect(mocks.placeSampleOrder).toHaveBeenCalledOnce();
    });

    it('resets the demo data', async () => {
        const { service, mocks } = testService();

        await service.resetDemoData();

        expect(mocks.resetDemoData).toHaveBeenCalledOnce();
    });

    it('reads and sets the clock speed', async () => {
        const { service, mocks } = testService();

        const speed = service.clockSpeed();
        await service.setClockSpeed(ClockSpeed.Thirty);

        expect(speed).toBe(ClockSpeed.Five);
        expect(mocks.setClockSpeed).toHaveBeenCalledWith(ClockSpeed.Thirty);
    });

    it('shows the last SMS code', () => {
        const { service } = testService();

        const code = service.lastSmsCode();

        expect(code).toBe(CODE);
    });

    it('arms and reports the "fail the next call" switch', () => {
        const { service, mocks } = testService();

        service.failNextCall();
        const isFailing = service.isNextCallFailing();

        expect(mocks.failNextCall).toHaveBeenCalledOnce();
        expect(isFailing).toBe(true);
    });
});
