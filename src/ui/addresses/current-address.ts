import { Injectable, inject } from '@angular/core';

import { CurrentAddressStore } from '../../application-core/addresses/current-address-store';
import { DeviceLocation } from '../../application-core/addresses/device-location';
import { MapProvider } from '../../application-core/maps/map-provider';
import { addressLine } from './address-line';
import type { IAddressLine } from './address-line';

/**
 * Where the customer's food goes now: the current address kept on the device, or, before one is
 * set, the place at the device's location, so the restaurants can be browsed from the first
 * start. Undefined when neither is known, such as when the location may not be read.
 */
@Injectable({ providedIn: 'root' })
export class CurrentAddress {
    private readonly store = inject(CurrentAddressStore);
    private readonly location = inject(DeviceLocation);
    private readonly maps = inject(MapProvider);

    /** The current address, or the place where the device is. */
    async current(): Promise<IAddressLine | undefined> {
        const kept = await this.store.readDeviceAddresses();
        if (kept.current !== null) {
            return addressLine(kept.current.address);
        }
        return this.atDevice();
    }

    /** The place at the device's location, as the map names it. */
    async atDevice(): Promise<IAddressLine | undefined> {
        const position = await this.location.currentPosition();
        if (!position.isOk) {
            return undefined;
        }
        const place = await this.maps.placeAt(position.value);
        return place.isOk ? addressLine(place.value) : undefined;
    }
}
