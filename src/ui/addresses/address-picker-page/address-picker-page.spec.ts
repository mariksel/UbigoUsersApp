import { TestBed } from '@angular/core/testing';
import type { ComponentFixture } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it } from 'vitest';

import { CurrentAddressStore } from '../../../application-core/addresses/current-address-store';
import { DeviceLocation } from '../../../application-core/addresses/device-location';
import { LocationPermission } from '../../../application-core/addresses/location-permission';
import { MapProvider } from '../../../application-core/maps/map-provider';
import { MapViewKind } from '../../maps/map-view';
import { SyntheticMapViewKind } from '../../maps/synthetic-map-view-kind';
import {
    FAILURES,
    HOME,
    StubCurrentAddressStore,
    StubDeviceLocation,
    StubMapProvider,
} from '../addresses.testing';
import { AddressPickerPage } from './address-picker-page';

let store: StubCurrentAddressStore;
let location: StubDeviceLocation;
let maps: StubMapProvider;

async function render(): Promise<ComponentFixture<AddressPickerPage>> {
    TestBed.configureTestingModule({
        providers: [
            provideRouter([]),
            { provide: CurrentAddressStore, useValue: store },
            { provide: DeviceLocation, useValue: location },
            { provide: MapProvider, useValue: maps },
            { provide: MapViewKind, useClass: SyntheticMapViewKind },
        ],
    });
    const fixture = TestBed.createComponent(AddressPickerPage);
    await fixture.whenStable();
    await fixture.whenStable();
    return fixture;
}

async function useLocation(fixture: ComponentFixture<AddressPickerPage>): Promise<string> {
    const element = fixture.nativeElement as HTMLElement;
    element.querySelector<HTMLButtonElement>('.actions button')!.click();
    await fixture.whenStable();
    await fixture.whenStable();
    return element.querySelector('.panel')!.textContent;
}

describe('the address picker', () => {
    beforeEach(() => {
        store = new StubCurrentAddressStore();
        location = new StubDeviceLocation();
        maps = new StubMapProvider();
    });

    it('shows the map with the pin at the current address, and saving inactive', async () => {
        store.current = HOME;

        const fixture = await render();
        const element = fixture.nativeElement as HTMLElement;
        const save = element.querySelectorAll<HTMLButtonElement>('.actions button')[1]!;

        const found = element.querySelector('app-map-view');
        expect(found).not.toBeNull();
        expect(element.textContent).toContain('Rruga Myslym Shyri 24, Tirana');
        expect(save.disabled).toBe(true);
    });

    it('moves the pin to the device and shows the street found', async () => {
        store.current = HOME;
        const fixture = await render();

        const shown = await useLocation(fixture);

        expect(shown).toContain('Sheshi Skënderbej 1, Tirana');
    });

    it('says when the pin is outside the cities', async () => {
        store.current = HOME;
        const fixture = await render();
        maps.place = FAILURES.outsideCities;

        const shown = await useLocation(fixture);

        expect(shown).toContain('Ubigo does not deliver here yet.');
    });

    it('says when the location may not be read', async () => {
        store.current = HOME;
        const fixture = await render();
        location.permission = LocationPermission.Denied;

        const shown = await useLocation(fixture);

        expect(shown).toContain('The app may not read your location.');
    });

    it('says when the location could not be found', async () => {
        store.current = HOME;
        const fixture = await render();
        location.position = FAILURES.unavailable;

        const shown = await useLocation(fixture);

        expect(shown).toContain('Your location could not be found.');
    });

    it('says so when neither an address nor the location is known', async () => {
        location.position = FAILURES.unavailable;

        const fixture = await render();
        const element = fixture.nativeElement as HTMLElement;

        const found = element.querySelector('app-map-view');
        expect(found).toBeNull();
        expect(element.textContent).toContain('Your location could not be found.');
    });
});
