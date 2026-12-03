import type { IWakeUp } from '../../../application-core/system/time/wake-up';
import type { Duration } from '../../../domain/system/time/duration';
import type { Instant } from '../../../domain/system/time/instant';

/**
 * The device's own time and timers, which only the simulated clock and scheduler read: everything
 * else reads the simulated time through System's Clock port. Tests use a manual device time.
 */
export abstract class DeviceTime {
    /** The device's time now. */
    abstract now(): Instant;

    /** Calls `callback` once, after a delay of real time; never during this call. */
    abstract startTimer(delay: Duration, callback: () => void): IWakeUp;
}
