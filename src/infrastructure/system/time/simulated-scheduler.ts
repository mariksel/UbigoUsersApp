import { Scheduler } from '../../../application-core/system/time/scheduler';
import type { IWakeUp } from '../../../application-core/system/time/wake-up';
import { Duration } from '../../../domain/system/time/duration';
import type { Instant } from '../../../domain/system/time/instant';
import { deviceDelayUntil } from './clock-anchor';
import type { DeviceTime } from './device-time';
import type { SimulatedClock } from './simulated-clock';

/** One wake-up waiting, and when. */
interface IWaiting {
    readonly at: Instant;
    readonly wake: () => void;
    readonly order: number;
}

/** The order wake-ups run in: earliest first, then in the order they were asked for. */
function byTimeThenOrder(first: IWaiting, second: IWaiting): number {
    const byMoment = first.at.epochMilliseconds - second.at.epochMilliseconds;
    return byMoment === 0 ? first.order - second.order : byMoment;
}

/** The longest device timer it starts, in minutes; a later wake-up is timed again then. */
const LONGEST_TIMER_MINUTES = 60;
const LONGEST_TIMER = Duration.ofMinutes(LONGEST_TIMER_MINUTES);

/**
 * System's Scheduler while the fakes are bound (docs/design/modules/system.md): wakes waiters
 * when the simulated clock reaches their moments. It keeps one device timer, for the earliest
 * wake-up, and times it again whenever the clock's speed changes. Wake-ups due together run
 * earliest first, then in the order they were asked for. A wake-up that throws is a bug: it stops
 * there and the error shows where, and those still due run on the next timer.
 */
export class SimulatedScheduler extends Scheduler {
    private waiting: readonly IWaiting[] = [];
    private asked = 0;
    private timer: IWakeUp | undefined;

    /** How many wake-ups are waiting. */
    get waitingCount(): number {
        return this.waiting.length;
    }

    constructor(
        private readonly clock: SimulatedClock,
        private readonly deviceTime: DeviceTime,
    ) {
        super();
        clock.onChange(() => {
            this.retime();
        });
    }

    wakeAt(at: Instant, wake: () => void): IWakeUp {
        const entry: IWaiting = { at, wake, order: this.asked };
        this.asked += 1;
        this.waiting = [...this.waiting, entry];
        this.retime();
        return {
            cancel: (): void => {
                this.waiting = this.waiting.filter((waiting) => waiting !== entry);
                this.retime();
            },
        };
    }

    /** Starts one device timer for the earliest wake-up, in place of any before. */
    private retime(): void {
        this.timer?.cancel();
        this.timer = undefined;
        const [earliest] = this.waiting.toSorted(byTimeThenOrder);
        if (earliest === undefined) {
            return;
        }
        const anchor = this.clock.currentAnchor();
        const deviceNow = this.deviceTime.now();
        const delay = deviceDelayUntil(anchor, deviceNow, earliest.at);
        const capped = delay.isLongerThan(LONGEST_TIMER) ? LONGEST_TIMER : delay;
        this.timer = this.deviceTime.startTimer(capped, () => {
            this.timer = undefined;
            this.wakeDue();
        });
    }

    /** Wakes each waiter whose moment has come, one at a time, then times the next. */
    private wakeDue(): void {
        try {
            let next = this.nextDue();
            while (next !== undefined) {
                const woken = next;
                this.waiting = this.waiting.filter((waiting) => waiting !== woken);
                woken.wake();
                next = this.nextDue();
            }
        } finally {
            this.retime();
        }
    }

    private nextDue(): IWaiting | undefined {
        const now = this.clock.now();
        const due = this.waiting.filter((waiting) => !waiting.at.isAfter(now));
        return due.toSorted(byTimeThenOrder)[0];
    }
}
