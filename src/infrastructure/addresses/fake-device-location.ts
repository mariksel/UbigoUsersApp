import type { CurrentAddressStore } from '../../application-core/addresses/current-address-store';
import { DeviceLocation } from '../../application-core/addresses/device-location';
import type { LocationFailure } from '../../application-core/addresses/location-failure';
import { LocationPermission } from '../../application-core/addresses/location-permission';
import { GeoPoint } from '../../domain/system/places/geo-point';
import type { Result } from '../../domain/system/results/result';
import { succeed } from '../../domain/system/results/result';

const SKANDERBEG_SQUARE = { latitude: 41.3275, longitude: 19.8187 };

/** Central Tirana, Skanderbeg Square: where the fake device is before anything is picked. */
export const CENTRAL_TIRANA: GeoPoint = GeoPoint.at(
    SKANDERBEG_SQUARE.latitude,
    SKANDERBEG_SQUARE.longitude,
);

/**
 * The device's location while the fakes are bound (FND-27, docs/design/modules/addresses.md): it
 * always grants permission, and the device is where the customer last picked on the synthetic
 * map, the current address's position, or central Tirana before any is set.
 */
export class FakeDeviceLocation extends DeviceLocation {
    constructor(private readonly addresses: CurrentAddressStore) {
        super();
    }

    requestPermission(): Promise<LocationPermission> {
        return Promise.resolve(LocationPermission.Granted);
    }

    async currentPosition(): Promise<Result<GeoPoint, LocationFailure>> {
        const { current } = await this.addresses.readDeviceAddresses();
        const position = current === null ? CENTRAL_TIRANA : current.address.position;
        return succeed(position);
    }
}
