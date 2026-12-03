import { describe, expect, it, vi } from 'vitest';

import { Duration } from '../../../domain/system/time/duration';
import { Instant } from '../../../domain/system/time/instant';
import { MANUAL_CLOCK_START, ManualClock } from './manual-clock.testing';
import { ManualScheduler } from './manual-scheduler.testing';

const START = 1_000_000;
const START_MOMENT = Instant.ofEpochMilliseconds(START);

/** The moment this many milliseconds after the tests' start. */
const after = (milliseconds: number): Instant => Instant.ofEpochMilliseconds(START + milliseconds);

/** How long after the tests' start a clock is. */
const sinceStart = (clock: ManualClock): number => clock.now().epochMilliseconds - START;

describe('a manual clock', () => {
    it('starts at 2026-12-03 12:00 UTC unless told otherwise', () => {
        const clock = new ManualClock();
        const expected = Date.UTC(2026, 11, 3, 12);

        const now = clock.now();

        expect(now).toBe(MANUAL_CLOCK_START);
        expect(now.epochMilliseconds).toBe(expected);
    });

    it('stays still until it is moved', () => {
        const clock = new ManualClock(START_MOMENT);

        const first = clock.now();
        const second = clock.now();

        expect(second).toBe(first);
    });

    it('moves on by a length of time', () => {
        const clock = new ManualClock(START_MOMENT);
        const step = Duration.ofSeconds(45);

        clock.advanceBy(step);

        const elapsed = sinceStart(clock);
        expect(elapsed).toBe(45_000);
    });

    it('moves on to a moment', () => {
        const clock = new ManualClock(START_MOMENT);
        const moment = after(60_000);

        clock.setTo(moment);

        const now = clock.now();
        expect(now).toBe(moment);
    });

    it('does not go back', () => {
        const clock = new ManualClock(START_MOMENT);
        const earlier = after(-1);

        const goingBack = (): void => {
            clock.setTo(earlier);
        };

        expect(goingBack).toThrow(RangeError);
    });
});

describe('a manual scheduler', () => {
    it('wakes nothing until the time is moved on', () => {
        const clock = new ManualClock(START_MOMENT);
        const scheduler = new ManualScheduler(clock);
        const wake = vi.fn<() => void>();

        scheduler.wakeAt(START_MOMENT, wake);

        expect(wake).not.toHaveBeenCalled();
        expect(scheduler.waitingCount).toBe(1);
    });

    it('wakes what is due at its own moment, earliest first, then same moments in turn', () => {
        const clock = new ManualClock(START_MOMENT);
        const scheduler = new ManualScheduler(clock);
        const woken: string[] = [];
        const wakeAs =
            (name: string): (() => void) =>
            (): void => {
                woken.push(`${name}@${sinceStart(clock)}`);
            };
        const wakeC = wakeAs('c');
        const wakeA = wakeAs('a');
        const wakeB = wakeAs('b');
        const wakeLate = wakeAs('late');
        const atOne = after(1000);
        const atThree = after(3000);
        const atNine = after(9000);
        const step = Duration.ofSeconds(5);
        scheduler.wakeAt(atThree, wakeC);
        scheduler.wakeAt(atOne, wakeA);
        scheduler.wakeAt(atOne, wakeB);
        scheduler.wakeAt(atNine, wakeLate);

        scheduler.advanceBy(step);

        const elapsed = sinceStart(clock);
        expect(woken).toEqual(['a@1000', 'b@1000', 'c@3000']);
        expect(elapsed).toBe(5000);
        expect(scheduler.waitingCount).toBe(1);
    });

    it('wakes what a wake-up asks for, when it is due too', () => {
        const clock = new ManualClock(START_MOMENT);
        const scheduler = new ManualScheduler(clock);
        const second = vi.fn<() => void>();
        const atOne = after(1000);
        const atTwo = after(2000);
        scheduler.wakeAt(atOne, () => {
            scheduler.wakeAt(atTwo, second);
        });

        scheduler.advanceTo(atTwo);

        expect(second).toHaveBeenCalledOnce();
    });

    it('wakes what is already due when asked to run it, without moving the clock', () => {
        const clock = new ManualClock(START_MOMENT);
        const scheduler = new ManualScheduler(clock);
        const wake = vi.fn<() => void>();
        const earlier = after(-1000);
        scheduler.wakeAt(earlier, wake);

        scheduler.runDue();

        const now = clock.now();
        expect(wake).toHaveBeenCalledOnce();
        expect(now).toBe(START_MOMENT);
    });

    it('does not wake what was called off, however often it is called off', () => {
        const clock = new ManualClock(START_MOMENT);
        const scheduler = new ManualScheduler(clock);
        const wake = vi.fn<() => void>();
        const atOne = after(1000);
        const step = Duration.ofSeconds(2);
        const wakeUp = scheduler.wakeAt(atOne, wake);

        wakeUp.cancel();
        wakeUp.cancel();
        scheduler.advanceBy(step);

        expect(wake).not.toHaveBeenCalled();
        expect(scheduler.waitingCount).toBe(0);
    });
});
