import type { IDeliveryPlace } from '../../application-core/restaurants/delivery-place';
import { City } from '../../domain/system/albania/city';
import { GeoPoint } from '../../domain/system/places/geo-point';

/** Positions used in tests, as plain degrees. */
const DEGREES = {
    demoLatitude: 41.32209,
    demoLongitude: 19.81264,
    durresLatitude: 41.3233,
    durresLongitude: 19.4547,
};

/**
 * The demo customer's address for tests: Rruga Myslym Shyri 24, Tirana, at the position the
 * Addresses fake's sample data gives it.
 */
export const DEMO_PLACE: IDeliveryPlace = {
    position: GeoPoint.at(DEGREES.demoLatitude, DEGREES.demoLongitude),
    city: City.Tirana,
};

/** An address in Durrës, which no sample restaurant delivers to. */
export const DURRES_PLACE: IDeliveryPlace = {
    position: GeoPoint.at(DEGREES.durresLatitude, DEGREES.durresLongitude),
    city: City.Durres,
};

/** A place in Tirana by its degrees. */
export const tiranaPlace = (latitude: number, longitude: number): IDeliveryPlace => ({
    position: GeoPoint.at(latitude, longitude),
    city: City.Tirana,
});
