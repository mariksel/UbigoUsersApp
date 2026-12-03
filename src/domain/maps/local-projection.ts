import type { FieldsOf } from '../system/classes/fields-of';
import { GeoPoint } from '../system/places/geo-point';
import { EARTH_RADIUS_METRES, radians } from '../system/places/sphere';
import { MapPoint } from './map-point';

/** Metres along a meridian for each degree of latitude, on the sphere distances use. */
const METRES_PER_DEGREE = radians(1) * EARTH_RADIUS_METRES;

/** Metres east for each degree of longitude, at a latitude. */
function metresPerDegreeEast(origin: GeoPoint): number {
    const latitude = radians(origin.latitude);
    return METRES_PER_DEGREE * Math.cos(latitude);
}

/**
 * Lays positions near an origin flat, in metres east and south of it, as a city's map does: exact
 * enough over a few kilometres, and the same in both directions, so a point converted to the plane
 * and back is where it was.
 */
export class LocalProjection {
    /** A projection about an origin. */
    static create({ origin }: FieldsOf<LocalProjection>): LocalProjection {
        return new LocalProjection(origin);
    }

    declare private readonly brand: never;

    private constructor(
        /** The position at the plane's origin, 0 metres east and south. */
        readonly origin: GeoPoint,
    ) {
        Object.freeze(this);
    }

    /** A position's point on the plane. */
    toMapPoint(position: GeoPoint): MapPoint {
        const east =
            (position.longitude - this.origin.longitude) * metresPerDegreeEast(this.origin);
        const south = (this.origin.latitude - position.latitude) * METRES_PER_DEGREE;
        return MapPoint.at(east, south);
    }

    /** The position at a point on the plane. */
    toGeoPoint(point: MapPoint): GeoPoint {
        const latitude = this.origin.latitude - point.y / METRES_PER_DEGREE;
        const longitude = this.origin.longitude + point.x / metresPerDegreeEast(this.origin);
        return GeoPoint.at(latitude, longitude);
    }
}
