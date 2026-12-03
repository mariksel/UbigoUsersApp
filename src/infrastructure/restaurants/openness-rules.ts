import type { Openness } from '../../application-core/restaurants/openness';
import type { Restaurant } from '../../domain/restaurants/restaurant';
import type { Instant } from '../../domain/system/time/instant';

/**
 * Whether a restaurant is open at a moment of the simulated clock, and when that next changes
 * (REQ-DISC-5, REQ-DISC-7).
 */
export function opennessAt(restaurant: Restaurant, now: Instant): Openness {
    const hours = restaurant.openingHours;
    const openness: Openness = hours.isOpenAt(now)
        ? { isOpen: true, closesAt: hours.nextClosingAfter(now) }
        : { isOpen: false, opensAt: hours.nextOpeningAfter(now) };
    return Object.freeze(openness);
}

/**
 * The order restaurants are listed in (REQ-DISC-5): open ones first, then closed ones, the
 * soonest to open first. Restaurants that compare the same keep their order when sorted.
 */
export function byOpenFirst(first: Openness, second: Openness): number {
    if (first.isOpen || second.isOpen) {
        return Number(second.isOpen) - Number(first.isOpen);
    }
    return first.opensAt.epochMilliseconds - second.opensAt.epochMilliseconds;
}
