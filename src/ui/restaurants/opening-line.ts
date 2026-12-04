import type { Openness } from '../../application-core/restaurants/openness';
import type { Instant } from '../../domain/system/time/instant';
import { tiraneTimeOf } from '../../domain/system/time/tirane-time';
import type { ITiraneTime } from '../../domain/system/time/tirane-time';
import { TEXT } from '../system/text/text';

const TWO_DIGITS = 2;

const twoDigits = (value: number): string => `${value}`.padStart(TWO_DIGITS, '0');

/** A time of day in Albanian time on the 24-hour clock: `08:00` (REQ-DISC-7). */
export function clockTime(moment: Instant): string {
    const time = tiraneTimeOf(moment);
    return `${twoDigits(time.hour)}:${twoDigits(time.minute)}`;
}

const isSameDay = (first: ITiraneTime, second: ITiraneTime): boolean =>
    first.year === second.year && first.month === second.month && first.day === second.day;

/** When a closed restaurant opens: `Opens at 18:00` today, or `Opens tomorrow at 08:00`. */
export function nextOpening(opensAt: Instant, now: Instant): string {
    const time = clockTime(opensAt);
    const opening = tiraneTimeOf(opensAt);
    const today = tiraneTimeOf(now);
    return isSameDay(opening, today)
        ? TEXT.restaurants.openness.opensAt(time)
        : TEXT.restaurants.openness.opensTomorrowAt(time);
}

/**
 * Whether a restaurant is open, as its page says it: `Open until 23:00`, `Open 24 hours` for a
 * place that never closes, or closed until when.
 */
export function openingLine(openness: Openness, now: Instant): string {
    if (openness.isOpen) {
        if (openness.closesAt === null) {
            return TEXT.restaurants.openness.openAroundTheClock;
        }
        const time = clockTime(openness.closesAt);
        return TEXT.restaurants.openness.openUntil(time);
    }
    const opening = nextOpening(openness.opensAt, now);
    return TEXT.restaurants.openness.closedUntil(opening);
}
