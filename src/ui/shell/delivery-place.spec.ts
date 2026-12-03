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
} from '../addresses/addresses.testing';
import { resolveDeliveryPlace } from './delivery-place';

let store: StubCurrentAddressStore;
let location: StubDeviceLocation;

function resolve(): ReturnType<typeof resolveDeliveryPlace> {
    TestBed.configureTestingModule({
        providers: [
            { provide: CurrentAddressStore, useValue: store },
            { provide: DeviceLocation, useValue: location },
            { provide: MapProvider, useClass: StubMapProvider },
        ],
    });
    return TestBed.runInInjectionContext(resolveDeliveryPlace);
}

describe("the restaurants screens' delivery place", () => {
    beforeEach(() => {
        store = new StubCurrentAddressStore();
        location = new StubDeviceLocation();
    });

    it('is the current address, with its line', async () => {
        store.current = HOME;

        const place = await resolve();

        expect(place).toEqual({
            place: { position: HOME.address.position, city: 'Tirana' },
            line: 'Rruga Myslym Shyri 24, Tirana',
        });
    });

    it('is null when no address or location is known', async () => {
        location.position = FAILURES.unavailable;

        const place = await resolve();

        expect(place).toBeNull();
    });
});
