import type { FieldsOf } from '../classes/fields-of';
import { Duration } from './duration';
import type { EpochMilliseconds } from './numbers';
import { toEpochMilliseconds } from './numbers';

/**
 * A moment in time, as whole milliseconds since the start of 1970, UTC. Stored and sent as
 * ISO-8601 UTC, which Infrastructure converts; shown in Europe/Tirane. The core never reads the
 * time itself: it is given moments, or asks the Clock port.
 */
export class Instant {
    /** A moment from its milliseconds since the start of 1970, UTC. */
    static create({ epochMilliseconds }: FieldsOf<Instant>): Instant {
        return new Instant(epochMilliseconds);
    }

    /** A moment this many milliseconds after the start of 1970, UTC: a whole number from 0. */
    static ofEpochMilliseconds(epochMilliseconds: number): Instant {
        const checked = toEpochMilliseconds(epochMilliseconds);
        return new Instant(checked);
    }

    declare private readonly brand: never;

    private constructor(
        /** Whole milliseconds since the start of 1970, UTC. Two moments compare by it. */
        readonly epochMilliseconds: EpochMilliseconds,
    ) {
        Object.freeze(this);
    }

    /** The moment a length of time after this one. */
    plus(duration: Duration): Instant {
        return Instant.ofEpochMilliseconds(this.epochMilliseconds + duration.milliseconds);
    }

    /** The moment a length of time before this one, which must not be before 1970. */
    minus(duration: Duration): Instant {
        return Instant.ofEpochMilliseconds(this.epochMilliseconds - duration.milliseconds);
    }

    /**
     * How long ago an earlier moment was, as of this one. A moment after this one counts as just
     * now.
     */
    since(earlier: Instant): Duration {
        const age = Math.max(0, this.epochMilliseconds - earlier.epochMilliseconds);
        return Duration.ofMilliseconds(age);
    }

    /** Whether this moment comes before another. */
    isBefore(other: Instant): boolean {
        return this.epochMilliseconds < other.epochMilliseconds;
    }

    /** Whether this moment comes after another. */
    isAfter(other: Instant): boolean {
        return this.epochMilliseconds > other.epochMilliseconds;
    }

    /** Whether this moment is the same as another, or after it: whether it has come by then. */
    isAtOrAfter(other: Instant): boolean {
        return !this.isBefore(other);
    }

    /** Whether another moment is the same. */
    equals(other: Instant): boolean {
        return this.epochMilliseconds === other.epochMilliseconds;
    }
}

/** The later of two moments; the first, when they are the same. */
export const laterOf = (first: Instant, second: Instant): Instant =>
    second.isAfter(first) ? second : first;

/** The earlier of two moments; the first, when they are the same. */
export const earlierOf = (first: Instant, second: Instant): Instant =>
    second.isBefore(first) ? second : first;

/** The order of two moments, for sorting: below 0 when the first comes first. */
export const byTime = (first: Instant, second: Instant): number =>
    first.epochMilliseconds - second.epochMilliseconds;
