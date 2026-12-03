import type { FieldsOf } from '../system/classes/fields-of';
import type { Vehicle } from './vehicle';

/**
 * The driver of an order, as the customer sees them: a first name and a vehicle, with no phone
 * number (docs/design/modules/tracking.md).
 */
export class Driver {
    /** A driver, who must have a first name. */
    static create({ firstName, vehicle }: FieldsOf<Driver>): Driver {
        if (firstName.trim() === '') {
            throw new RangeError("A driver's first name must not be empty.");
        }
        return new Driver(firstName, vehicle);
    }

    declare private readonly brand: never;

    private constructor(
        /** The first name the customer sees, such as Arben. */
        readonly firstName: string,
        /** What the driver rides. */
        readonly vehicle: Vehicle,
    ) {
        Object.freeze(this);
    }
}
