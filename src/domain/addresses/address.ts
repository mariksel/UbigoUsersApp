import type { City } from '../system/albania/city';
import type { FieldsOf } from '../system/classes/fields-of';
import type { GeoPoint } from '../system/places/geo-point';
import type { Result } from '../system/results/result';
import { fail, succeed } from '../system/results/result';
import { AddressFailure } from './address-failure';

/** The longest street, in characters. */
export const STREET_MAX_LENGTH = 100;
/** The longest building or house number, floor or apartment, in characters. */
export const SHORT_DETAIL_MAX_LENGTH = 20;
/** The longest instructions for the driver, in characters. */
export const INSTRUCTIONS_MAX_LENGTH = 300;
/** The longest label, such as Home or Work, in characters. */
export const LABEL_MAX_LENGTH = 30;

/** An address as the customer typed it, before it is checked. */
export interface IAddressInput {
    /** Where it is, picked on the map or from the device's location. */
    readonly position: GeoPoint;
    /** Its city, one of the 16. */
    readonly city: City;
    /** The street. */
    readonly street: string;
    /** The building or house number. */
    readonly houseNumber: string;
    /** The floor; empty for none. */
    readonly floor: string;
    /** The apartment; empty for none. */
    readonly apartment: string;
    /** Instructions for the driver; empty for none. */
    readonly instructions: string;
    /** A label such as Home or Work; empty for none. */
    readonly label: string;
}

/** An optional detail, trimmed: null when it is empty. */
function optional(text: string): string | null {
    const trimmed = text.trim();
    return trimmed === '' ? null : trimmed;
}

const isTooLong = (text: string | null, limit: number): boolean =>
    text !== null && text.length > limit;

/** Whether text is kept as an address keeps it: trimmed, and not empty. */
const isKept = (text: string | null): boolean =>
    text === null || (text !== '' && text === text.trim());

/** Text compared as people mean it: without case or the spaces around it. */
const caseless = (text: string | null): string => (text ?? '').trim().toLowerCase();

/**
 * Where the food goes (REQ-ADDR-6): a position, the city, the street, the building or house
 * number, and an optional floor, apartment, instructions for the driver, and label such as Home or
 * Work. Whether the position is in one of the 16 cities is the map's to say, and the backend
 * refuses one outside them (REQ-ADDR-5).
 */
export class Address {
    /** An address from its fields, which must be as {@link Address.parse} makes them. */
    static create(fields: FieldsOf<Address>): Address {
        const texts = [
            fields.street,
            fields.houseNumber,
            fields.floor,
            fields.apartment,
            fields.instructions,
            fields.label,
        ];
        if (fields.street === '' || fields.houseNumber === '' || !texts.every(isKept)) {
            throw new RangeError('An address needs a street and a number, trimmed.');
        }
        if (Address.tooLong(fields)) {
            throw new RangeError('An address has a detail longer than it may be.');
        }
        return new Address(
            fields.position,
            fields.city,
            fields.street,
            fields.houseNumber,
            fields.floor,
            fields.apartment,
            fields.instructions,
            fields.label,
        );
    }

    /** An address from what the customer typed, trimmed; or a failure for its first problem. */
    static parse(input: IAddressInput): Result<Address, AddressFailure> {
        const street = input.street.trim();
        const houseNumber = input.houseNumber.trim();
        if (street === '') {
            return fail(AddressFailure.StreetMissing);
        }
        if (houseNumber === '') {
            return fail(AddressFailure.NumberMissing);
        }
        const fields: FieldsOf<Address> = {
            position: input.position,
            city: input.city,
            street,
            houseNumber,
            floor: optional(input.floor),
            apartment: optional(input.apartment),
            instructions: optional(input.instructions),
            label: optional(input.label),
        };
        if (Address.tooLong(fields)) {
            return fail(AddressFailure.TooLong);
        }
        const address = Address.create(fields);
        return succeed(address);
    }

    private static tooLong(fields: FieldsOf<Address>): boolean {
        return (
            isTooLong(fields.street, STREET_MAX_LENGTH) ||
            isTooLong(fields.houseNumber, SHORT_DETAIL_MAX_LENGTH) ||
            isTooLong(fields.floor, SHORT_DETAIL_MAX_LENGTH) ||
            isTooLong(fields.apartment, SHORT_DETAIL_MAX_LENGTH) ||
            isTooLong(fields.instructions, INSTRUCTIONS_MAX_LENGTH) ||
            isTooLong(fields.label, LABEL_MAX_LENGTH)
        );
    }

    declare private readonly brand: never;

    private constructor(
        /** Where it is. */
        readonly position: GeoPoint,
        /** Its city. */
        readonly city: City,
        /** The street, such as Rruga Myslym Shyri. */
        readonly street: string,
        /** The building or house number, such as 24. */
        readonly houseNumber: string,
        /** The floor, such as 2nd floor, or null. */
        readonly floor: string | null,
        /** The apartment, such as 5, or null. */
        readonly apartment: string | null,
        /** Instructions for the driver, or null. */
        readonly instructions: string | null,
        /** A label such as Home or Work, or null. */
        readonly label: string | null,
    ) {
        Object.freeze(this);
    }

    /**
     * Whether another address is the same place to deliver to: the same city, street, number,
     * floor and apartment, whatever their case. Its label and instructions may differ.
     */
    isSamePlaceAs(other: Address): boolean {
        return (
            this.city === other.city &&
            caseless(this.street) === caseless(other.street) &&
            caseless(this.houseNumber) === caseless(other.houseNumber) &&
            caseless(this.floor) === caseless(other.floor) &&
            caseless(this.apartment) === caseless(other.apartment)
        );
    }
}
