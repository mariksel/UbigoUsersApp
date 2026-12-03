import { List } from 'immutable';

import { CurrentAddressStore } from '../../application-core/addresses/current-address-store';
import type { IDeviceAddresses } from '../../application-core/addresses/device-addresses';
import { DeviceLocation } from '../../application-core/addresses/device-location';
import { LocationFailure } from '../../application-core/addresses/location-failure';
import { LocationPermission } from '../../application-core/addresses/location-permission';
import { MapFailure } from '../../application-core/maps/map-failure';
import type { PlaceFailure } from '../../application-core/maps/map-provider';
import type { IPlace } from '../../application-core/maps/place';
import { Address } from '../../domain/addresses/address';
import { toAddressId } from '../../domain/addresses/address-id';
import { SavedAddress } from '../../domain/addresses/saved-address';
import { City } from '../../domain/system/albania/city';
import { GeoPoint } from '../../domain/system/places/geo-point';
import { fail, succeed } from '../../domain/system/results/result';
import type { Result } from '../../domain/system/results/result';
import { MapProvider } from '../../application-core/maps/map-provider';
import { MapViewKind } from '../maps/map-view';
import { TestMapProvider } from '../maps/street-map.testing';
import { SyntheticMapViewKind } from '../maps/synthetic-map-view-kind';

/** Positions in degrees: the demo customer's door, and Skanderbeg Square. */
const DEGREES = {
    homeLatitude: 41.32209,
    homeLongitude: 19.81264,
    squareLatitude: 41.3275,
    squareLongitude: 19.8187,
};

/** The demo customer's Home address. */
export const HOME = SavedAddress.create({
    id: toAddressId('address-1'),
    address: Address.create({
        position: GeoPoint.at(DEGREES.homeLatitude, DEGREES.homeLongitude),
        city: City.Tirana,
        street: 'Rruga Myslym Shyri',
        houseNumber: '24',
        floor: null,
        apartment: null,
        instructions: null,
        label: 'Home',
    }),
});

/** Where the test device is. */
export const DEVICE_POSITION = GeoPoint.at(DEGREES.squareLatitude, DEGREES.squareLongitude);

/** The street the test map finds at a position. */
export const SKANDERBEG: IPlace = {
    position: DEVICE_POSITION,
    city: City.Tirana,
    street: 'Sheshi Skënderbej',
    houseNumber: '1',
};

/** A device that keeps the current address a test sets. */
export class StubCurrentAddressStore extends CurrentAddressStore {
    current: SavedAddress | null = null;

    readDeviceAddresses(): Promise<IDeviceAddresses> {
        const addedBeforeSignIn = List<SavedAddress>();
        return Promise.resolve({ current: this.current, addedBeforeSignIn });
    }

    setCurrent(): Promise<void> {
        return Promise.resolve();
    }

    keepBeforeSignIn(): Promise<void> {
        return Promise.resolve();
    }

    forgetBeforeSignIn(): Promise<void> {
        return Promise.resolve();
    }

    forgetAllBeforeSignIn(): Promise<void> {
        return Promise.resolve();
    }
}

/** A device location that answers as a test sets. */
export class StubDeviceLocation extends DeviceLocation {
    permission: LocationPermission = LocationPermission.Granted;
    position: Result<GeoPoint, LocationFailure> = succeed(DEVICE_POSITION);

    requestPermission(): Promise<LocationPermission> {
        return Promise.resolve(this.permission);
    }

    currentPosition(): Promise<Result<GeoPoint, LocationFailure>> {
        return Promise.resolve(this.position);
    }
}

/** The test map, which names the place a test sets. */
export class StubMapProvider extends TestMapProvider {
    place: Result<IPlace, PlaceFailure> = succeed(SKANDERBEG);

    override placeAt(): Promise<Result<IPlace, PlaceFailure>> {
        return Promise.resolve(this.place);
    }
}

/** The failures the stubs can answer with. */
export const FAILURES = {
    outsideCities: fail(MapFailure.OutsideCities),
    unavailable: fail(LocationFailure.Unavailable),
};

/** What the address picker and the restaurants routes' place need, for tests of the routes. */
export const ADDRESS_PICKER_PROVIDERS = [
    { provide: CurrentAddressStore, useClass: StubCurrentAddressStore },
    { provide: DeviceLocation, useClass: StubDeviceLocation },
    { provide: MapProvider, useClass: StubMapProvider },
    { provide: MapViewKind, useClass: SyntheticMapViewKind },
];
