import type { RestaurantId } from '../../domain/system/ids/restaurant-id';
import type { Duration } from '../../domain/system/time/duration';
import type { Instant } from '../../domain/system/time/instant';
import { laterOf } from '../../domain/system/time/instant';

/** One stop of a delivery's route as planned: when the driver arrives and collects. */
export interface IPlannedStop {
    /** The restaurant or shop collected from. */
    readonly restaurantId: RestaurantId;
    /** When the driver arrives there. */
    readonly arriveAt: Instant;
    /**
     * When the driver collects the food and leaves: on arrival, or once the food is ready if
     * the restaurant could not have it ready sooner. The part is planned to be ready then.
     */
    readonly pickUpAt: Instant;
    /**
     * When the restaurant starts preparing, so its food is ready as the driver collects it and
     * does not wait (FND-56, FND-100).
     */
    readonly preparationStartsAt: Instant;
}

/**
 * A delivery's route as planned: when its driver is assigned, each stop in the order the driver
 * visits them, and when the driver hands everything over in one drop (FND-56).
 */
export interface IDeliveryPlan {
    /** When the driver is assigned and sets off. */
    readonly driverAssignedAt: Instant;
    /** The stops still on the route, in the order the driver visits them. */
    readonly stops: readonly IPlannedStop[];
    /** When the driver hands the delivery over at the address. */
    readonly deliveredAt: Instant;
}

/** A stop to time: its restaurant, how soon its food can be ready, and how it is prepared. */
export interface IStopToTime {
    /** The restaurant or shop. */
    readonly restaurantId: RestaurantId;
    /** The soonest its food can be ready. */
    readonly readyFrom: Instant;
    /** How long it takes to prepare. */
    readonly preparationTime: Duration;
    /** When its restaurant started preparing, if it has; null while the start can still move. */
    readonly startedAt: Instant | null;
}

/** The stops timed along a ride, and when the ride reaches the address. */
export interface ITimedStops {
    /** The stops, in the order given, with their times. */
    readonly stops: readonly IPlannedStop[];
    /** When the driver reaches the address. */
    readonly deliveredAt: Instant;
}

/** The stops timed so far, and when the driver left the last of them. */
interface IRidden {
    readonly stops: readonly IPlannedStop[];
    readonly leftAt: Instant;
}

/**
 * Times a ride through stops, in order, from a moment the driver sets off: the driver collects at
 * each stop on arrival, or waits there until the food can be ready, and each restaurant not yet
 * started is told to start so its food is ready as the driver collects it (FND-56, FND-100).
 * `rides` holds the ride to each stop from the one before, then the ride to the address.
 */
export function timeStops(
    setOffAt: Instant,
    stops: readonly IStopToTime[],
    rides: readonly Duration[],
): ITimedStops {
    const start: IRidden = { stops: [], leftAt: setOffAt };
    const ridden = stops.reduce((done, stop, index): IRidden => {
        const ride = rides[index];
        if (ride === undefined) {
            throw new RangeError(`No ride is given to the stop at ${stop.restaurantId}.`);
        }
        const arriveAt = done.leftAt.plus(ride);
        const pickUpAt = laterOf(arriveAt, stop.readyFrom);
        const preparationStartsAt = stop.startedAt ?? pickUpAt.minus(stop.preparationTime);
        const planned: IPlannedStop = {
            restaurantId: stop.restaurantId,
            arriveAt,
            pickUpAt,
            preparationStartsAt,
        };
        return { stops: [...done.stops, Object.freeze(planned)], leftAt: pickUpAt };
    }, start);
    const lastRide = rides[stops.length];
    if (lastRide === undefined) {
        throw new RangeError('No ride is given to the address.');
    }
    const deliveredAt = ridden.leftAt.plus(lastRide);
    return Object.freeze({ stops: Object.freeze(ridden.stops), deliveredAt });
}
