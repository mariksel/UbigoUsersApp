import type { Duration } from '../../../domain/system/time/duration';
import type { Instant } from '../../../domain/system/time/instant';
import { laterOf } from '../../../domain/system/time/instant';
import type { ManualClock } from './manual-clock.testing';
import { Scheduler } from './scheduler';
import type { IWakeUp } from './wake-up';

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

/**
 * A scheduler for tests, driving a manual clock. Nothing wakes until the test moves the time on;
 * then each wake-up due runs at its moment, or now for a moment already past: earliest first,
 * and those at the same moment in the order they were asked for.
 */
export class ManualScheduler extends Scheduler {
    private waiting: readonly IWaiting[] = [];
    private asked = 0;

    /** How many wake-ups are waiting. */
    get waitingCount(): number {
        return this.waiting.length;
    }

    constructor(private readonly clock: ManualClock) {
        super();
    }

    wakeAt(at: Instant, wake: () => void): IWakeUp {
        const entry: IWaiting = { at, wake, order: this.asked };
        this.asked += 1;
        this.waiting = [...this.waiting, entry];
        return {
            cancel: (): void => {
                this.waiting = this.waiting.filter((waiting) => waiting !== entry);
            },
        };
    }

    /** Moves the clock on to a moment, waking everything due on the way at its own moment. */
    advanceTo(moment: Instant): void {
        let next = this.nextDue(moment);
        while (next !== undefined) {
            const woken = next;
            this.waiting = this.waiting.filter((waiting) => waiting !== woken);
            const now = this.clock.now();
            const wokenAt = laterOf(woken.at, now);
            this.clock.setTo(wokenAt);
            woken.wake();
            next = this.nextDue(moment);
        }
        this.clock.setTo(moment);
    }

    /** Moves the clock on by a length of time, waking everything due on the way. */
    advanceBy(duration: Duration): void {
        const now = this.clock.now();
        const moment = now.plus(duration);
        this.advanceTo(moment);
    }

    /** Wakes everything already due, without moving the clock. */
    runDue(): void {
        const now = this.clock.now();
        this.advanceTo(now);
    }

    private nextDue(moment: Instant): IWaiting | undefined {
        const due = this.waiting.filter((waiting) => !waiting.at.isAfter(moment));
        return due.toSorted(byTimeThenOrder)[0];
    }
}
