import type { List } from 'immutable';

import type { FieldsOf } from '../system/classes/fields-of';
import type { GeoPoint } from '../system/places/geo-point';

/** A river, as the line along its middle, such as the Lana through Tirana. */
export class Water {
    /** A river from its name and two positions along it at least. */
    static create({ name, course }: FieldsOf<Water>): Water {
        if (course.size < 2) {
            throw new RangeError('A river runs through two positions at least.');
        }
        return new Water(name, course);
    }

    declare private readonly brand: never;

    private constructor(
        /** Its name, written along it. */
        readonly name: string,
        /** The positions along its middle, from one end to the other. */
        readonly course: List<GeoPoint>,
    ) {
        Object.freeze(this);
    }
}
