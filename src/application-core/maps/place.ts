import type { City } from '../../domain/system/albania/city';
import type { GeoPoint } from '../../domain/system/places/geo-point';

/** A position named by the map: its city, its nearest street, and a house number there. */
export interface IPlace {
    /** The position, on its street. */
    readonly position: GeoPoint;
    /** The city it is in. */
    readonly city: City;
    /** The nearest street's name, such as Rruga Myslym Shyri. */
    readonly street: string;
    /** The nearest house number on that street, such as 24. */
    readonly houseNumber: string;
}
