import type { FieldsOf } from '../system/classes/fields-of';
import type { GeoPoint } from '../system/places/geo-point';
import type { StreetKind } from './street-kind';

/** A straight street between two positions, with the name an address on it takes. */
export class Street {
    /** A street from its fields; its name must not be empty. */
    static create({ name, kind, start, end }: FieldsOf<Street>): Street {
        if (name.trim() === '') {
            throw new RangeError('A street needs a name.');
        }
        return new Street(name, kind, start, end);
    }

    declare private readonly brand: never;

    private constructor(
        /** Its name, such as Rruga Myslym Shyri. */
        readonly name: string,
        /** Whether it is a main road or a side street. */
        readonly kind: StreetKind,
        /** One end: the north end of a street running north to south, or the west end. */
        readonly start: GeoPoint,
        /** The other end. */
        readonly end: GeoPoint,
    ) {
        Object.freeze(this);
    }
}
