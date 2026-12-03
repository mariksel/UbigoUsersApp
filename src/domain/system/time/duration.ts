import type { FieldsOf } from '../classes/fields-of';
import type { Milliseconds } from './numbers';
import { toMilliseconds } from './numbers';

const MS_PER_SECOND = 1000;
const SECONDS_PER_MINUTE = 60;
const ZERO = toMilliseconds(0);

/** A length of time, such as 45 seconds until a restaurant answers. */
export class Duration {
    /** No time at all. */
    static readonly none = new Duration(ZERO);

    /** A length of time from its milliseconds. */
    static create({ milliseconds }: FieldsOf<Duration>): Duration {
        return new Duration(milliseconds);
    }

    /** A length of time in milliseconds, which must be a whole number from 0. */
    static ofMilliseconds(milliseconds: number): Duration {
        const checked = toMilliseconds(milliseconds);
        return new Duration(checked);
    }

    /** A length of time in seconds, which must come to whole milliseconds from 0. */
    static ofSeconds(seconds: number): Duration {
        return Duration.ofMilliseconds(seconds * MS_PER_SECOND);
    }

    /** A length of time in minutes, which must come to whole milliseconds from 0. */
    static ofMinutes(minutes: number): Duration {
        return Duration.ofSeconds(minutes * SECONDS_PER_MINUTE);
    }

    declare private readonly brand: never;

    private constructor(
        /** How long it is, in whole milliseconds. */
        readonly milliseconds: Milliseconds,
    ) {
        Object.freeze(this);
    }

    /** This length and another together. */
    plus(other: Duration): Duration {
        return Duration.ofMilliseconds(this.milliseconds + other.milliseconds);
    }

    /** This length some number of times over, such as at a faster clock speed, rounded. */
    times(factor: number): Duration {
        const scaled = Math.round(this.milliseconds * factor);
        return Duration.ofMilliseconds(scaled);
    }

    /** Whether this is longer than another length. */
    isLongerThan(other: Duration): boolean {
        return this.milliseconds > other.milliseconds;
    }

    /** Whether this is shorter than another length. */
    isShorterThan(other: Duration): boolean {
        return this.milliseconds < other.milliseconds;
    }

    /** Whether another length is the same. */
    equals(other: Duration): boolean {
        return this.milliseconds === other.milliseconds;
    }
}
