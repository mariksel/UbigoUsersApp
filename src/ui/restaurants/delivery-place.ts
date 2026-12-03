import type { IDeliveryPlace } from '../../application-core/restaurants/delivery-place';

/**
 * Where the restaurants screens deliver to, as the shell resolves it for their routes, since
 * Restaurants may not use Addresses: the place, and the address as Home's header writes it.
 */
export interface ICurrentDeliveryPlace {
    /** The address's position and city, which discovery and the menu's delivery take. */
    readonly place: IDeliveryPlace;
    /** The address on one line: `Rruga Myslym Shyri 24, Tirana`. */
    readonly line: string;
}
