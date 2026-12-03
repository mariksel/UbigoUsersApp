import { TestBed } from '@angular/core/testing';
import { List } from 'immutable';
import { describe, expect, it } from 'vitest';

import { AddressesApi } from '../../../application-core/addresses/addresses-api';
import { AddressesFailure } from '../../../application-core/addresses/addresses-failure';
import { Address } from '../../../domain/addresses/address';
import { toAddressId } from '../../../domain/addresses/address-id';
import { SavedAddress } from '../../../domain/addresses/saved-address';
import { City } from '../../../domain/system/albania/city';
import { GeoPoint } from '../../../domain/system/places/geo-point';
import { fail, succeed } from '../../../domain/system/results/result';
import { ProfileAddresses } from './profile-addresses';

const HOME = SavedAddress.create({
    id: toAddressId('address-1'),
    address: Address.create({
        position: GeoPoint.at(41.3262, 19.8152),
        city: City.Tirana,
        street: 'Rruga Myslym Shyri',
        houseNumber: '24',
        floor: null,
        apartment: null,
        instructions: null,
        label: 'Home',
    }),
});

async function rendered(answer: unknown): Promise<HTMLElement> {
    const api = { listAddresses: () => Promise.resolve(answer) } as unknown as AddressesApi;
    TestBed.configureTestingModule({ providers: [{ provide: AddressesApi, useValue: api }] });
    const fixture = TestBed.createComponent(ProfileAddresses);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
}

describe("the profile's saved addresses", () => {
    it('lists them', async () => {
        const addresses = List([HOME]);
        const read = succeed(addresses);

        const element = await rendered(read);

        expect(element.querySelector('h2')?.textContent).toBe('Saved addresses');
        expect(element.querySelector('.strong')?.textContent).toBe('Rruga Myslym Shyri 24');
        expect(element.querySelector('.muted')?.textContent).toBe('Tirana · Home');
    });

    it('says when there are none', async () => {
        const addresses = List();
        const read = succeed(addresses);

        const element = await rendered(read);

        expect(element.querySelector('.empty')?.textContent).toBe('No saved addresses yet.');
    });

    it('shows nothing to a signed-out customer', async () => {
        const read = fail(AddressesFailure.SignInRequired);

        const element = await rendered(read);

        const section = element.querySelector('section');
        expect(section).toBeNull();
    });
});
