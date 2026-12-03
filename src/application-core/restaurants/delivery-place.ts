import type { City } from '../../domain/system/albania/city';
import type { GeoPoint } from '../../domain/system/places/geo-point';

/**
 * Where an order would be delivered, as Restaurants needs it: the address's position and city,
 * not the address itself, since Restaurants may not use Addresses
 * (docs/design/modules/restaurants.md).
 */
export interface IDeliveryPlace {
    /** The address's position on the map. */
    readonly position: GeoPoint;
    /** The address's city. */
    readonly city: City;
}
