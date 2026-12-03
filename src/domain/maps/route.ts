import { List } from 'immutable';

import type { FieldsOf } from '../system/classes/fields-of';
import { GeoPoint } from '../system/places/geo-point';
import type { Metres } from '../system/places/numbers';
import { toMetres } from '../system/places/numbers';
import { Duration } from '../system/time/duration';
import { required } from '../system/validation/required';

/** A route cut at a point along it: the part behind and the part ahead, which share the point. */
export interface IRouteSplit {
    /** From the start to the point. */
    readonly travelled: List<GeoPoint>;
    /** From the point to the end. */
    readonly remaining: List<GeoPoint>;
}

/** How far along a route each of its positions is, from 0 at the start. */
function distancesAlong(points: List<GeoPoint>): List<number> {
    const empty = List<number>();
    return points.reduce((distances, point, index) => {
        const last = distances.last(0);
        // A negative index counts from the end, so the start has no position before it.
        const previous = index === 0 ? undefined : points.get(index - 1);
        const step = previous === undefined ? 0 : previous.straightLineMetresTo(point);
        return distances.push(last + step);
    }, empty);
}

const between = (from: GeoPoint, to: GeoPoint, fraction: number): GeoPoint =>
    GeoPoint.at(
        from.latitude + (to.latitude - from.latitude) * fraction,
        from.longitude + (to.longitude - from.longitude) * fraction,
    );

/**
 * A way along the streets from one position to another, and how long a driver takes to ride it,
 * as the map service gives it (docs/design/modules/maps.md). Tracking finds the driver on it from
 * the time ridden.
 */
export class Route {
    /** A route through one position at least, ridden in a length of time. */
    static create({ points, rideTime }: FieldsOf<Route>): Route {
        if (points.isEmpty()) {
            throw new RangeError('A route runs through one position at least.');
        }
        return new Route(points, rideTime);
    }

    declare private readonly brand: never;

    private constructor(
        /** The positions along it, from start to end, joined by straight lines. */
        readonly points: List<GeoPoint>,
        /** How long the ride takes, from start to end. */
        readonly rideTime: Duration,
    ) {
        Object.freeze(this);
    }

    /** Where it starts. */
    start(): GeoPoint {
        const first = this.points.first();
        return required(first, "a route's start");
    }

    /** Where it ends. */
    end(): GeoPoint {
        const last = this.points.last();
        return required(last, "a route's end");
    }

    /** Its length, along the streets. */
    length(): Metres {
        const distances = distancesAlong(this.points);
        const total = distances.last(0);
        return toMetres(total);
    }

    /** How far along it a driver is after riding for a time: the end once the ride is over. */
    distanceAfter(ridden: Duration): Metres {
        const length = this.length();
        if (!ridden.isShorterThan(this.rideTime)) {
            return length;
        }
        const fraction = ridden.milliseconds / this.rideTime.milliseconds;
        return toMetres(length * fraction);
    }

    /** The position a distance along it; the end, beyond its length. */
    pointAlong(distance: Metres): GeoPoint {
        const end = this.end();
        const { remaining } = this.split(distance);
        return remaining.first(end);
    }

    /** Where a driver is after riding for a time. */
    pointAfter(ridden: Duration): GeoPoint {
        const distance = this.distanceAfter(ridden);
        return this.pointAlong(distance);
    }

    /** The time left to ride from a distance along it to the end. */
    timeLeftFrom(distance: Metres): Duration {
        const length = this.length();
        if (length === 0 || distance >= length) {
            return Duration.none;
        }
        const fraction = (length - distance) / length;
        return this.rideTime.times(fraction);
    }

    /** It cut a distance along, as a tracking map draws the part ridden and the part to go. */
    split(distance: Metres): IRouteSplit {
        const distances = distancesAlong(this.points);
        const ahead = distances.findIndex((along) => along > distance);
        if (ahead === -1) {
            const end = this.end();
            return { travelled: this.points, remaining: List.of(end) };
        }
        const behind = this.points.get(ahead - 1);
        const next = this.points.get(ahead);
        const from = required(behind, 'a route position behind the cut');
        const to = required(next, 'a route position ahead of the cut');
        const fromDistance = distances.get(ahead - 1, 0);
        const span = distances.get(ahead, 0) - fromDistance;
        const cut = between(from, to, (distance - fromDistance) / span);
        const travelled = this.points.take(ahead).push(cut);
        const remaining = this.points.skip(ahead).unshift(cut);
        return { travelled, remaining };
    }
}
