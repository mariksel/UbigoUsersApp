import type { FieldsOf } from '../system/classes/fields-of';
import type { GeoPoint } from '../system/places/geo-point';
import type { PlotKind } from './plot-kind';

/** The land between streets: a rectangle of buildings, or a park. */
export class Plot {
    /** A plot from its corners; the north-west one must be north and west of the other. */
    static create({ kind, northWest, southEast }: FieldsOf<Plot>): Plot {
        if (
            northWest.latitude <= southEast.latitude ||
            northWest.longitude >= southEast.longitude
        ) {
            throw new RangeError('A plot runs from its north-west corner to its south-east one.');
        }
        return new Plot(kind, northWest, southEast);
    }

    declare private readonly brand: never;

    private constructor(
        /** A block or a park. */
        readonly kind: PlotKind,
        /** Its north-west corner. */
        readonly northWest: GeoPoint,
        /** Its south-east corner. */
        readonly southEast: GeoPoint,
    ) {
        Object.freeze(this);
    }
}
