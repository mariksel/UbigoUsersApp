import type { FieldsOf } from '../system/classes/fields-of';
import type { Metres } from '../system/places/numbers';
import { toMetres } from '../system/places/numbers';
import type { OffsetMetres } from './numbers';
import { toOffsetMetres } from './numbers';

/**
 * A point on a map's flat plane, in metres from its origin: x to the east and y to the south, as
 * a screen draws them. A `LocalProjection` converts it to and from a `GeoPoint`.
 */
export class MapPoint {
    /** A point from its offsets. */
    static create({ x, y }: FieldsOf<MapPoint>): MapPoint {
        return new MapPoint(x, y);
    }

    /** A point from plain metres east and south of the origin, which must be finite. */
    static at(x: number, y: number): MapPoint {
        const east = toOffsetMetres(x);
        const south = toOffsetMetres(y);
        return new MapPoint(east, south);
    }

    declare private readonly brand: never;

    private constructor(
        /** Metres east of the origin; west when below 0. */
        readonly x: OffsetMetres,
        /** Metres south of the origin; north when below 0. */
        readonly y: OffsetMetres,
    ) {
        Object.freeze(this);
    }

    /** The straight distance to another point on the plane. */
    distanceTo(other: MapPoint): Metres {
        const distance = Math.hypot(other.x - this.x, other.y - this.y);
        return toMetres(distance);
    }

    /** The point a fraction of the way to another: this one at 0, the other at 1. */
    towards(other: MapPoint, fraction: number): MapPoint {
        return MapPoint.at(
            this.x + (other.x - this.x) * fraction,
            this.y + (other.y - this.y) * fraction,
        );
    }

    /** Whether another point is the same. */
    equals(other: MapPoint): boolean {
        return this.x === other.x && this.y === other.y;
    }
}
