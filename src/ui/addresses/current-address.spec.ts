import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { CurrentAddressStore } from '../../application-core/addresses/current-address-store';
import { DeviceLocation } from '../../application-core/addresses/device-location';
import { MapProvider } from '../../application-core/maps/map-provider';
import {
    FAILURES,
    HOME,
    StubCurrentAddressStore,
    StubDeviceLocation,
    StubMapProvider,
} from './addresses.testing';
import { CurrentAddress } from './current-address';

let store: StubCurrentAddressStore;
let location: StubDeviceLocation;
let maps: StubMapProvider;

function currentAddress(): CurrentAddress {
    TestBed.configureTestingModule({
        providers: [
            { provide: CurrentAddressStore, useValue: store },
            { provide: DeviceLocation, useValue: location },
            { provide: MapProvider, useValue: maps },
        ],
    });
    return TestBed.inject(CurrentAddress);
}

describe('the current address', () => {
    beforeEach(() => {
        store = new StubCurrentAddressStore();
        location = new StubDeviceLocation();
        maps = new StubMapProvider();
    });

    it('is the address kept on the device', async () => {
        store.current = HOME;

        const found = await currentAddress().current();

        expect(found?.line).toBe('Rruga Myslym Shyri 24, Tirana');
    });

    it('is the place at the device before an address is set', async () => {
        const found = await currentAddress().current();

        expect(found?.line).toBe('Sheshi Skënderbej 1, Tirana');
    });

    it('is unknown when the device cannot tell where it is', async () => {
        location.position = FAILURES.unavailable;

        const found = await currentAddress().current();

        expect(found).toBeUndefined();
    });

    it('is unknown when the device is outside the cities', async () => {
        maps.place = FAILURES.outsideCities;

        const found = await currentAddress().current();

        expect(found).toBeUndefined();
    });
});
