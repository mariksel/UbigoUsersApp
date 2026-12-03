import type { ClockSpeed } from '../../../application-core/system/time/clock-speed';
import { ClockSpeed as Speeds } from '../../../application-core/system/time/clock-speed';
import { Duration } from '../../../domain/system/time/duration';
import type { Instant } from '../../../domain/system/time/instant';

/**
 * The simulated clock, as stored: a simulated time, the device time it was set at, and a speed
 * (docs/design/integrations/fake-backend.md#simulated-clock-and-speed).
 */
export interface IClockAnchor {
    /** The simulated time when the anchor was set. */
    readonly simulatedAt: Instant;
    /** The device's time when the anchor was set. */
    readonly deviceAt: Instant;
    /** How fast simulated time runs from then. */
    readonly speed: ClockSpeed;
}

/** The anchor of a clock at the device's time and 1×, as at first launch and after a reset. */
export const realTimeAnchor = (deviceNow: Instant): IClockAnchor => ({
    simulatedAt: deviceNow,
    deviceAt: deviceNow,
    speed: Speeds.One,
});

/**
 * The simulated time at a device time: the anchor's simulated time plus the device time passed
 * since, times the speed. A device time before the anchor's, as when the device's clock is set
 * back, counts as none passed, so simulated time never goes back.
 */
export function simulatedNow(anchor: IClockAnchor, deviceNow: Instant): Instant {
    const passed = deviceNow.since(anchor.deviceAt);
    const simulatedPassed = passed.times(anchor.speed);
    return anchor.simulatedAt.plus(simulatedPassed);
}

/** A new anchor at a device time, at a new speed, so the simulated time does not jump. */
export function reanchored(
    anchor: IClockAnchor,
    deviceNow: Instant,
    speed: ClockSpeed,
): IClockAnchor {
    const simulatedAt = simulatedNow(anchor, deviceNow);
    return { simulatedAt, deviceAt: deviceNow, speed };
}

/**
 * How much device time passes until the simulated clock reaches a moment, rounded up so that it
 * has been reached by then; none for a moment already come.
 */
export function deviceDelayUntil(anchor: IClockAnchor, deviceNow: Instant, at: Instant): Duration {
    const now = simulatedNow(anchor, deviceNow);
    const simulatedDelay = at.since(now);
    const deviceDelay = Math.ceil(simulatedDelay.milliseconds / anchor.speed);
    return Duration.ofMilliseconds(deviceDelay);
}
