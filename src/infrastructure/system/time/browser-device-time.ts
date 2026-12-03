import type { IWakeUp } from '../../../application-core/system/time/wake-up';
import type { Duration } from '../../../domain/system/time/duration';
import { Instant } from '../../../domain/system/time/instant';
import { DeviceTime } from './device-time';

/** The device's time and timers, from the browser. */
export class BrowserDeviceTime extends DeviceTime {
    now(): Instant {
        const now = Date.now();
        return Instant.ofEpochMilliseconds(now);
    }

    startTimer(delay: Duration, callback: () => void): IWakeUp {
        const timer = setTimeout(callback, delay.milliseconds);
        return {
            cancel: (): void => {
                clearTimeout(timer);
            },
        };
    }
}
