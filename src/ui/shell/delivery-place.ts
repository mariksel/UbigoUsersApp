import { inject } from '@angular/core';

import type { IAddressLine } from '../addresses/address-line';
import { CurrentAddress } from '../addresses/current-address';
import type { ICurrentDeliveryPlace } from '../restaurants/delivery-place';

/**
 * The current address as the restaurants screens take it, since Restaurants may not use
 * Addresses: its position and city, and its line for Home's header.
 */
export const toDeliveryPlace = (address: IAddressLine): ICurrentDeliveryPlace => ({
    place: { position: address.position, city: address.city },
    line: address.line,
});

/**
 * Resolves the restaurants screens' `place`: the current address, or the place at the device's
 * location before one is set; null when neither is known.
 */
export async function resolveDeliveryPlace(): Promise<ICurrentDeliveryPlace | null> {
    const addresses = inject(CurrentAddress);
    const found = await addresses.current();
    return found === undefined ? null : toDeliveryPlace(found);
}
