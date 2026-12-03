import { describe, expect, it, vi } from 'vitest';

import { ClockSpeed } from '../../../application-core/system/time/clock-speed';
import { MANUAL_CLOCK_START } from '../../../application-core/system/time/manual-clock.testing';
import { Duration } from '../../../domain/system/time/duration';
import type { Instant } from '../../../domain/system/time/instant';
import { testFakeBackend } from '../fake-backend/fake-backend.testing';
import { SimulatedClock } from './simulated-clock';
import { SimulatedScheduler } from './simulated-scheduler';

/** The simulated moment this many milliseconds after the start. */
function after(milliseconds: number): Instant {
    const duration = Duration.ofMilliseconds(milliseconds);
    return MANUAL_CLOCK_START.plus(duration);
}

/** How long after the start the simulated clock is. */
const sinceStart = (clock: SimulatedClock): number =>
    clock.now().epochMilliseconds - MANUAL_CLOCK_START.epochMilliseconds;

/** A simulated scheduler over fresh storage, with its clock and the device time behind it. */
function testScheduler(): ReturnType<typeof testFakeBackend> & {
    clock: SimulatedClock;
    scheduler: SimulatedScheduler;
} {
    const test = testFakeBackend();
    const clock = new SimulatedClock(test.deviceTime, test.backend);
    const scheduler = new SimulatedScheduler(clock, test.deviceTime);
    return { ...test, clock, scheduler };
}

describe('the simulated scheduler', () => {
    it('wakes a waiter when the simulated clock reaches its moment', () => {
        const { scheduler, deviceTime, clock } = testScheduler();
        const woken: number[] = [];
        const at = after(45_000);
        scheduler.wakeAt(at, () => {
            const passed = sinceStart(clock);
            woken.push(passed);
        });
        const justBefore = Duration.ofMilliseconds(44_999);
        const theRest = Duration.ofMilliseconds(1);

        deviceTime.advanceBy(justBefore);
        const wokenBefore = [...woken];
        deviceTime.advanceBy(theRest);

        expect(wokenBefore).toEqual([]);
        expect(woken).toEqual([45_000]);
        expect(scheduler.waitingCount).toBe(0);
    });

    it('wakes sooner in device time at a higher speed', async () => {
        const { scheduler, deviceTime, clock } = testScheduler();
        const wake = vi.fn<() => void>();
        await clock.setSpeed(ClockSpeed.Thirty);
        const at = after(60_000);
        scheduler.wakeAt(at, wake);
        const twoSeconds = Duration.ofSeconds(2);

        deviceTime.advanceBy(twoSeconds);

        expect(wake).toHaveBeenCalledOnce();
    });

    it('times its wake-up again when the speed changes while it waits', async () => {
        const { scheduler, deviceTime, clock } = testScheduler();
        const wake = vi.fn<() => void>();
        const at = after(100_000);
        scheduler.wakeAt(at, wake);
        const tenSeconds = Duration.ofSeconds(10);
        const threeSeconds = Duration.ofSeconds(3);
        const sixSeconds = Duration.ofSeconds(6);

        deviceTime.advanceBy(tenSeconds);
        await clock.setSpeed(ClockSpeed.Ten);
        deviceTime.advanceBy(threeSeconds);
        const wasWokenEarly = wake.mock.calls.length > 0;
        deviceTime.advanceBy(sixSeconds);

        expect(wasWokenEarly).toBe(false);
        expect(wake).toHaveBeenCalledOnce();
    });

    it('wakes a moment already come soon after, never during the call', () => {
        const { scheduler, deviceTime } = testScheduler();
        const wake = vi.fn<() => void>();

        scheduler.wakeAt(MANUAL_CLOCK_START, wake);
        const calledDuring = wake.mock.calls.length;
        deviceTime.advanceBy(Duration.none);

        expect(calledDuring).toBe(0);
        expect(wake).toHaveBeenCalledOnce();
    });

    it('wakes those due together earliest first, then in the order asked', () => {
        const { scheduler, deviceTime } = testScheduler();
        const woken: string[] = [];
        const wakeAs =
            (name: string): (() => void) =>
            (): void => {
                woken.push(name);
            };
        const wakeLate = wakeAs('late');
        const wakeFirst = wakeAs('first');
        const wakeSecond = wakeAs('second');
        const atTwo = after(2000);
        const atOne = after(1000);
        scheduler.wakeAt(atTwo, wakeLate);
        scheduler.wakeAt(atOne, wakeFirst);
        scheduler.wakeAt(atOne, wakeSecond);
        const fiveSeconds = Duration.ofSeconds(5);

        deviceTime.advanceBy(fiveSeconds);

        expect(woken).toEqual(['first', 'second', 'late']);
    });

    it('does not wake what was called off', () => {
        const { scheduler, deviceTime } = testScheduler();
        const wake = vi.fn<() => void>();
        const at = after(1000);
        const wakeUp = scheduler.wakeAt(at, wake);
        const fiveSeconds = Duration.ofSeconds(5);

        wakeUp.cancel();
        deviceTime.advanceBy(fiveSeconds);

        expect(wake).not.toHaveBeenCalled();
        expect(deviceTime.timerCount).toBe(0);
    });

    it('waits more than its longest timer by timing again', () => {
        const { scheduler, deviceTime } = testScheduler();
        const wake = vi.fn<() => void>();
        const at = after(3 * 60 * 60_000);
        scheduler.wakeAt(at, wake);
        const twoHours = Duration.ofMinutes(120);
        const anHour = Duration.ofMinutes(60);

        deviceTime.advanceBy(twoHours);
        const wasWokenEarly = wake.mock.calls.length > 0;
        deviceTime.advanceBy(anHour);

        expect(wasWokenEarly).toBe(false);
        expect(wake).toHaveBeenCalledOnce();
    });

    it('stops at a wake-up that throws, and wakes the rest due on its next timer', () => {
        const { scheduler, deviceTime } = testScheduler();
        const after1 = vi.fn<() => void>();
        const at = after(1000);
        scheduler.wakeAt(at, () => {
            throw new Error('A bug in a fake.');
        });
        scheduler.wakeAt(at, after1);
        const twoSeconds = Duration.ofSeconds(2);
        const advancing = (): void => {
            deviceTime.advanceBy(twoSeconds);
        };

        expect(advancing).toThrow('A bug in a fake.');
        const wasWokenWithTheBug = after1.mock.calls.length > 0;
        deviceTime.advanceBy(Duration.none);

        expect(wasWokenWithTheBug).toBe(false);
        expect(after1).toHaveBeenCalledOnce();
    });
});
