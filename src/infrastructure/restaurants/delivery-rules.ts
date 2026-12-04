import type { IDeliveryPlace } from '../../application-core/restaurants/delivery-place';
import type { IDeliveryQuote } from '../../application-core/restaurants/delivery-quote';
import { RestaurantKind } from '../../domain/restaurants/restaurant-kind';
import type { Money } from '../../domain/system/money/numbers';
import { toMoney } from '../../domain/system/money/numbers';
import type { Metres } from '../../domain/system/places/numbers';
import { Duration } from '../../domain/system/time/duration';
import type { ISampleRestaurant } from './sample-restaurants';

/**
 * The fake backend's delivery rules (docs/design/integrations/fake-backend.md#sample-data): how
 * far a restaurant delivers, the fee, and the time. They are the backend's rules, so they stay in
 * the fake and go away with it.
 */

/** The furthest a restaurant delivers, in a straight line. */
export const DELIVERY_RANGE_METRES = 7000;
/** How far the base fee takes an order. */
export const BASE_FEE_METRES = 2000;
/** What each started kilometre after the first 2 km adds to the fee, in whole lek. */
export const FEE_PER_STARTED_KILOMETRE_LEK = 50;
/** How fast a driver rides, in kilometres an hour. */
export const RIDE_KILOMETRES_PER_HOUR = 25;

const METRES_PER_KILOMETRE = 1000;
const MS_PER_HOUR = 3_600_000;
const MS_PER_MINUTE = 60_000;
/** The delivery time is rounded up to this many minutes. */
const TIME_STEP_MINUTES = 5;
/** The delivery time is shown as a range this many minutes wide. */
const TIME_RANGE_MINUTES = 10;

/**
 * The delivery fee for a distance: the base fee up to 2 km, plus 50 ALL for each started
 * kilometre after that, so 2.1 km adds 50 ALL and 3.1 km adds 100 ALL.
 */
export function deliveryFee(baseFee: Money, distance: Metres): Money {
    const beyond = Math.max(0, distance - BASE_FEE_METRES);
    const startedKilometres = Math.ceil(beyond / METRES_PER_KILOMETRE);
    return toMoney(baseFee + startedKilometres * FEE_PER_STARTED_KILOMETRE_LEK);
}

/** How long a driver takes to ride a straight-line distance, to the millisecond. */
export function rideTime(distance: Metres): Duration {
    const metresPerMs = (RIDE_KILOMETRES_PER_HOUR * METRES_PER_KILOMETRE) / MS_PER_HOUR;
    const milliseconds = Math.round(distance / metresPerMs);
    return Duration.ofMilliseconds(milliseconds);
}

/**
 * When an order arrives, as a 10-minute range from when the restaurant accepts it: the
 * preparation time and the ride, rounded up to 5 minutes, then 10 minutes more.
 */
export function deliveryTimeRange(
    preparationTime: Duration,
    ride: Duration,
): readonly [earliest: Duration, latest: Duration] {
    const total = preparationTime.plus(ride);
    const stepMs = TIME_STEP_MINUTES * MS_PER_MINUTE;
    const steps = Math.ceil(total.milliseconds / stepMs);
    const earliest = Duration.ofMilliseconds(steps * stepMs);
    const width = Duration.ofMinutes(TIME_RANGE_MINUTES);
    const latest = earliest.plus(width);
    return [earliest, latest];
}

/**
 * What delivery from a sample restaurant to a place costs and takes; `undefined` when it does not
 * deliver there: another city, or more than 7 km away in a straight line. The ride is worked out
 * from the straight-line distance, since Restaurants may not use Maps. Ubigo's store, placed at
 * the warehouse that serves the order, charges its flat fee at any distance in range (FND-97,
 * U204).
 */
export function deliveryQuote(
    sample: ISampleRestaurant,
    place: IDeliveryPlace,
): IDeliveryQuote | undefined {
    const { restaurant } = sample;
    const distance = restaurant.position.straightLineMetresTo(place.position);
    if (place.city !== restaurant.city || distance > DELIVERY_RANGE_METRES) {
        return undefined;
    }
    const ride = rideTime(distance);
    const isFlatFee = restaurant.kind === RestaurantKind.Ubigo;
    const [earliest, latest] = deliveryTimeRange(sample.preparationTime, ride);
    const quote: IDeliveryQuote = {
        fee: isFlatFee ? sample.baseDeliveryFee : deliveryFee(sample.baseDeliveryFee, distance),
        earliest,
        latest,
        distance,
    };
    return Object.freeze(quote);
}
