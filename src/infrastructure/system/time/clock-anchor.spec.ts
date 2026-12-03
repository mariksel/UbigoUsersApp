import { describe, expect, it } from 'vitest';

import { ClockSpeed } from '../../../application-core/system/time/clock-speed';
import { Duration } from '../../../domain/system/time/duration';
import { Instant } from '../../../domain/system/time/instant';
import type { IClockAnchor } from './clock-anchor';
import { deviceDelayUntil, realTimeAnchor, reanchored, simulatedNow } from './clock-anchor';

const DEVICE_START = Instant.ofEpochMilliseconds(1_000_000);
const SIMULATED_START = Instant.ofEpochMilliseconds(5_000_000);
const AT_TEN: IClockAnchor = {
    simulatedAt: SIMULATED_START,
    deviceAt: DEVICE_START,
    speed: ClockSpeed.Ten,
};

/** The device time this many milliseconds after the anchor's. */
const deviceAfter = (milliseconds: number): Instant =>
    Instant.ofEpochMilliseconds(1_000_000 + milliseconds);

/** How far a simulated moment is past the anchor's simulated time. */
const simulatedSince = (moment: Instant): number =>
    moment.epochMilliseconds - SIMULATED_START.epochMilliseconds;

describe('a clock anchor', () => {
    it('starts at the device time at 1×', () => {
        const anchor = realTimeAnchor(DEVICE_START);

        expect(anchor).toEqual({
            simulatedAt: DEVICE_START,
            deviceAt: DEVICE_START,
            speed: ClockSpeed.One,
        });
    });

    it.each([
        [0, 0],
        [1000, 10_000],
        [60_000, 600_000],
    ])('after %i ms of device time at 10×, is %i ms on', (deviceMs, simulatedMs) => {
        const deviceNow = deviceAfter(deviceMs);

        const now = simulatedNow(AT_TEN, deviceNow);

        const passed = simulatedSince(now);
        expect(passed).toBe(simulatedMs);
    });

    it('does not go back when the device time does', () => {
        const deviceNow = Instant.ofEpochMilliseconds(0);

        const now = simulatedNow(AT_TEN, deviceNow);

        expect(now).toEqual(SIMULATED_START);
    });

    it('keeps the time when the speed changes', () => {
        const deviceNow = deviceAfter(1000);

        const anchor = reanchored(AT_TEN, deviceNow, ClockSpeed.Two);
        const later = deviceAfter(2000);
        const now = simulatedNow(anchor, later);

        const passed = simulatedSince(now);
        expect(anchor.speed).toBe(ClockSpeed.Two);
        expect(passed).toBe(12_000);
    });

    it.each([
        [10_000, 1000],
        [10_005, 1001],
        [0, 0],
        [-5000, 0],
    ])('needs device time to reach %i ms on at 10×: %i ms', (simulatedMs, deviceMs) => {
        const at = Instant.ofEpochMilliseconds(5_000_000 + simulatedMs);

        const delay = deviceDelayUntil(AT_TEN, DEVICE_START, at);

        const expected = Duration.ofMilliseconds(deviceMs);
        expect(delay).toEqual(expected);
    });
});
