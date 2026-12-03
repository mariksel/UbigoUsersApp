import type { IPlace } from '../../application-core/maps/place';
import type { City } from '../../domain/system/albania/city';
import type { GeoPoint } from '../../domain/system/places/geo-point';
import { TEXT } from '../system/text/text';

/** An address's position and how it reads on one line. */
export interface IAddressLine {
    readonly position: GeoPoint;
    readonly city: City;
    /** `Rruga Myslym Shyri 24, Tirana`. */
    readonly line: string;
}

/** The parts of an address its line is written from: a saved address, or a place on the map. */
interface IAddressParts {
    readonly position: GeoPoint;
    readonly city: City;
    readonly street: string;
    readonly houseNumber: string;
}

/** An address, or a place the map named, on one line. */
export function addressLine(parts: IAddressParts | IPlace): IAddressLine {
    const { position, city, street, houseNumber } = parts;
    return { position, city, line: TEXT.addresses.line(street, houseNumber, city) };
}
