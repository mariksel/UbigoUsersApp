import type { Duration } from '../../../domain/system/time/duration';
import { Instant } from '../../../domain/system/time/instant';
import { Clock } from './clock';

const START_EPOCH_MILLISECONDS = 1_796_299_200_000;

/** The moment a manual clock starts at unless told otherwise: 2026-12-03 12:00 UTC. */
export const MANUAL_CLOCK_START = Instant.ofEpochMilliseconds(START_EPOCH_MILLISECONDS);

/** A clock for tests, which moves only when the test says so, so every timed step is fixed. */
export class ManualClock extends Clock {
    private current: Instant;

    constructor(start: Instant = MANUAL_CLOCK_START) {
        super();
        this.current = start;
    }

    now(): Instant {
        return this.current;
    }

    /** Sets the time to a moment, which must not be before the time now. */
    setTo(moment: Instant): void {
        if (moment.isBefore(this.current)) {
            throw new RangeError('A manual clock does not go back.');
        }
        this.current = moment;
    }

    /** Moves the time on by a length of time. */
    advanceBy(duration: Duration): void {
        const later = this.current.plus(duration);
        this.setTo(later);
    }
}
