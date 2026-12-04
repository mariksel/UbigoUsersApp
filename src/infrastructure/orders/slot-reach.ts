import type { GeoPoint } from '../../domain/system/places/geo-point';
import { Duration } from '../../domain/system/time/duration';
import type { Instant } from '../../domain/system/time/instant';
import { rideTime } from '../restaurants/delivery-rules';
import type { ISampleRestaurant } from '../restaurants/sample-restaurants';
import type { IKitchenToReach } from './schedule-rules';
import { earliestFinish } from './schedule-rules';

const NO_RIDE = Duration.ofMilliseconds(0);

/** The straight-line ride from a place to an address, or none when there is no address. */
function rideTo(from: GeoPoint, deliverTo: GeoPoint | null): Duration {
    if (deliverTo === null) {
        return NO_RIDE;
    }
    const distance = from.straightLineMetresTo(deliverTo);
    return rideTime(distance);
}

/**
 * A sample restaurant as a kitchen to reach a slot from (U208): its hours and preparation time,
 * and the straight-line ride to the address it delivers to, or none for pickup.
 */
export function kitchenOf(sample: ISampleRestaurant, deliverTo: GeoPoint | null): IKitchenToReach {
    const { restaurant } = sample;
    const ride = rideTo(restaurant.position, deliverTo);
    return {
        openingHours: restaurant.openingHours,
        preparationTime: sample.preparationTime,
        ride,
    };
}

/**
 * The soonest an order from these restaurants can be done, delivered to an address or ready for
 * pickup when there is none; a slot before it cannot be reached (U208).
 */
export function soonestDone(
    samples: readonly ISampleRestaurant[],
    deliverTo: GeoPoint | null,
    now: Instant,
): Instant {
    const kitchens = samples.map((sample) => kitchenOf(sample, deliverTo));
    return earliestFinish(now, kitchens);
}
