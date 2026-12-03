import type { FieldsOf } from '../classes/fields-of';
import type { Degrees, Metres } from './numbers';
import { toDegrees, toMetres } from './numbers';
import { EARTH_RADIUS_METRES, radians } from './sphere';

const MAX_LATITUDE = 90;
const MAX_LONGITUDE = 180;

const isWithin = (degrees: number, limit: number): boolean =>
    Number.isFinite(degrees) && Math.abs(degrees) <= limit;

/**
 * A position on the Earth: a latitude and a longitude, in degrees. Any module can name it, such as
 * an address's location or a restaurant's, without using Maps (docs/design/modules/README.md).
 */
export class GeoPoint {
    /** A position, which must have a latitude from -90 to 90 and a longitude from -180 to 180. */
    static create({ latitude, longitude }: FieldsOf<GeoPoint>): GeoPoint {
        if (!isWithin(latitude, MAX_LATITUDE) || !isWithin(longitude, MAX_LONGITUDE)) {
            throw new RangeError(`Invalid position: ${latitude}, ${longitude}.`);
        }
        return new GeoPoint(latitude, longitude);
    }

    /** A position from plain degrees, checked as {@link GeoPoint.create} checks it. */
    static at(latitude: number, longitude: number): GeoPoint {
        const latitudeDegrees = toDegrees(latitude);
        const longitudeDegrees = toDegrees(longitude);
        return GeoPoint.create({ latitude: latitudeDegrees, longitude: longitudeDegrees });
    }

    declare private readonly brand: never;

    private constructor(
        /** North of the equator, from -90 to 90. */
        readonly latitude: Degrees,
        /** East of Greenwich, from -180 to 180. */
        readonly longitude: Degrees,
    ) {
        Object.freeze(this);
    }

    /**
     * The straight-line distance to another position, over the Earth's surface as a sphere, in
     * metres, not rounded.
     */
    straightLineMetresTo(to: GeoPoint): Metres {
        const latitude = radians(to.latitude - this.latitude);
        const longitude = radians(to.longitude - this.longitude);
        const fromRadians = radians(this.latitude);
        const toRadians = radians(to.latitude);
        const haversine =
            Math.sin(latitude / 2) ** 2 +
            Math.cos(fromRadians) * Math.cos(toRadians) * Math.sin(longitude / 2) ** 2;
        const root = Math.sqrt(haversine);
        const bounded = Math.min(1, root);
        const metres = 2 * EARTH_RADIUS_METRES * Math.asin(bounded);
        return toMetres(metres);
    }

    /** Whether another position is the same. */
    equals(other: GeoPoint): boolean {
        return this.latitude === other.latitude && this.longitude === other.longitude;
    }
}

/** The straight-line distance between two positions, in metres, not rounded. */
export const straightLineMetres = (from: GeoPoint, to: GeoPoint): Metres =>
    from.straightLineMetresTo(to);
