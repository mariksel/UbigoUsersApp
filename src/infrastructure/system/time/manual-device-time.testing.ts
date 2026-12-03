import type { IWakeUp } from '../../../application-core/system/time/wake-up';
import type { Duration } from '../../../domain/system/time/duration';
import type { Instant } from '../../../domain/system/time/instant';
import { MANUAL_CLOCK_START } from '../../../application-core/system/time/manual-clock.testing';
import { DeviceTime } from './device-time';

/** One timer waiting, and when it is due. */
interface ITimer {
    readonly at: Instant;
    readonly callback: () => void;
    readonly order: number;
}

/** The order timers fire in: earliest first, then in the order they were started. */
function byTimeThenOrder(first: ITimer, second: ITimer): number {
    const byMoment = first.at.epochMilliseconds - second.at.epochMilliseconds;
    return byMoment === 0 ? first.order - second.order : byMoment;
}

/**
 * The device's time for tests: it moves only when the test says so, and fires the timers due on
 * the way, earliest first, each at its own moment.
 */
export class ManualDeviceTime extends DeviceTime {
    private current: Instant;
    private timers: readonly ITimer[] = [];
    private started = 0;

    /** How many timers are waiting. */
    get timerCount(): number {
        return this.timers.length;
    }

    constructor(start: Instant = MANUAL_CLOCK_START) {
        super();
        this.current = start;
    }

    now(): Instant {
        return this.current;
    }

    startTimer(delay: Duration, callback: () => void): IWakeUp {
        const at = this.current.plus(delay);
        const timer: ITimer = { at, callback, order: this.started };
        this.started += 1;
        this.timers = [...this.timers, timer];
        return {
            cancel: (): void => {
                this.timers = this.timers.filter((waiting) => waiting !== timer);
            },
        };
    }

    /** Moves the time on, firing each timer due on the way at its own moment. */
    advanceBy(duration: Duration): void {
        const end = this.current.plus(duration);
        let next = this.nextDue(end);
        while (next !== undefined) {
            const fired = next;
            this.timers = this.timers.filter((waiting) => waiting !== fired);
            if (fired.at.isAfter(this.current)) {
                this.current = fired.at;
            }
            fired.callback();
            next = this.nextDue(end);
        }
        this.current = end;
    }

    private nextDue(end: Instant): ITimer | undefined {
        const due = this.timers.filter((timer) => !timer.at.isAfter(end));
        return due.toSorted(byTimeThenOrder)[0];
    }
}
