import type { FieldsOf } from '../system/classes/fields-of';
import { Duration } from '../system/time/duration';
import type { Instant } from '../system/time/instant';

const SLOT_MINUTES = 15;

/** How wide a slot is: 15 minutes, such as 19:30 to 19:45 (FND-73). */
export const SLOT_WIDTH = Duration.ofMinutes(SLOT_MINUTES);

/**
 * Whether a moment starts a slot: a whole quarter hour. Albania's offset from UTC is a whole
 * number of hours, so a quarter hour in UTC is one in Europe/Tirane too.
 */
export const isSlotStart = (moment: Instant): boolean =>
    moment.epochMilliseconds % SLOT_WIDTH.milliseconds === 0;

/**
 * A 15-minute slot later the same day for which a customer schedules an order (FND-73, FND-100):
 * the slot it is delivered in, or, for pickup, the slot it is ready in.
 */
export class TimeSlot {
    /** A slot from its start, which must be a whole quarter hour. */
    static create({ start }: FieldsOf<TimeSlot>): TimeSlot {
        if (!isSlotStart(start)) {
            throw new RangeError(
                `A slot must start on a quarter hour, not at ${start.epochMilliseconds}.`,
            );
        }
        return new TimeSlot(start);
    }

    declare private readonly brand: never;

    private constructor(
        /** When it starts. */
        readonly start: Instant,
    ) {
        Object.freeze(this);
    }

    /** When it ends: 15 minutes after its start. */
    end(): Instant {
        return this.start.plus(SLOT_WIDTH);
    }

    /** Whether another slot is the same. */
    equals(other: TimeSlot): boolean {
        return this.start.equals(other.start);
    }
}
