import type { GeoPoint } from '../../domain/system/places/geo-point';
import type { Result } from '../../domain/system/results/result';
import type { LocationFailure } from './location-failure';
import type { LocationPermission } from './location-permission';

/**
 * The device's position and the permission to read it, to set the address from the device's
 * location (REQ-ADDR-2). The fake, `FakeDeviceLocation`, grants permission and gives a position on
 * the synthetic map (FND-27); a native adapter replaces it in I05.
 */
export abstract class DeviceLocation {
    /** Asks the customer, if need be, whether the app may read the position. */
    abstract requestPermission(): Promise<LocationPermission>;

    /** Where the device is. */
    abstract currentPosition(): Promise<Result<GeoPoint, LocationFailure>>;
}
