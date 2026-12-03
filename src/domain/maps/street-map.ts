import type { List } from 'immutable';

import type { City } from '../system/albania/city';
import type { FieldsOf } from '../system/classes/fields-of';
import type { GeoPoint } from '../system/places/geo-point';
import { LocalProjection } from './local-projection';
import type { Plot } from './plot';
import type { Street } from './street';
import type { Water } from './water';

/**
 * The map of a city's delivery area: its streets, the plots between them, its rivers and its
 * roundabouts, on real positions, so the data stays right when a real map replaces the synthetic
 * one (docs/design/modules/maps.md).
 */
export class StreetMap {
    /** A map from its fields; the area runs from its north-west corner to its south-east one. */
    static create(fields: FieldsOf<StreetMap>): StreetMap {
        const { northWest, southEast } = fields;
        if (
            northWest.latitude <= southEast.latitude ||
            northWest.longitude >= southEast.longitude
        ) {
            throw new RangeError('A map runs from its north-west corner to its south-east one.');
        }
        return new StreetMap(
            fields.city,
            fields.centre,
            northWest,
            southEast,
            fields.streets,
            fields.plots,
            fields.waters,
            fields.roundabouts,
        );
    }

    declare private readonly brand: never;

    private constructor(
        /** The city it maps. */
        readonly city: City,
        /** The city's centre, where its plane's origin is. */
        readonly centre: GeoPoint,
        /** The area's north-west corner. */
        readonly northWest: GeoPoint,
        /** The area's south-east corner. */
        readonly southEast: GeoPoint,
        /** The streets, main roads first. */
        readonly streets: List<Street>,
        /** The blocks and parks between the streets. */
        readonly plots: List<Plot>,
        /** The rivers. */
        readonly waters: List<Water>,
        /** The centres of the roundabouts. */
        readonly roundabouts: List<GeoPoint>,
    ) {
        Object.freeze(this);
    }

    /** The flat plane of the map, about its centre, for drawing and measuring. */
    projection(): LocalProjection {
        return LocalProjection.create({ origin: this.centre });
    }

    /** Whether a position is inside the mapped area. */
    contains(position: GeoPoint): boolean {
        return (
            position.latitude <= this.northWest.latitude &&
            position.latitude >= this.southEast.latitude &&
            position.longitude >= this.northWest.longitude &&
            position.longitude <= this.southEast.longitude
        );
    }
}
