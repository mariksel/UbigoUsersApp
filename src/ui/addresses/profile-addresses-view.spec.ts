import { List } from 'immutable';
import { describe, expect, it } from 'vitest';

import { AddressesFailure } from '../../application-core/addresses/addresses-failure';
import { Address } from '../../domain/addresses/address';
import { toAddressId } from '../../domain/addresses/address-id';
import { SavedAddress } from '../../domain/addresses/saved-address';
import { City } from '../../domain/system/albania/city';
import { GeoPoint } from '../../domain/system/places/geo-point';
import { fail, succeed } from '../../domain/system/results/result';
import { addressRow, profileAddressesView } from './profile-addresses-view';

function saved(details: Partial<Pick<Address, 'floor' | 'apartment' | 'label'>>): SavedAddress {
    const position = GeoPoint.at(41.3262, 19.8152);
    const address = Address.create({
        position,
        city: City.Tirana,
        street: 'Rruga Myslym Shyri',
        houseNumber: '24',
        floor: null,
        apartment: null,
        instructions: null,
        label: null,
        ...details,
    });
    return SavedAddress.create({ id: toAddressId('address-1'), address });
}

describe('a saved address row', () => {
    it('shows the street and the city', () => {
        const address = saved({});

        const row = addressRow(address);

        expect(row).toEqual({
            id: 'address-1',
            street: 'Rruga Myslym Shyri 24',
            details: 'Tirana',
        });
    });

    it('adds the label, apartment and floor', () => {
        const address = saved({ label: 'Home', apartment: '5', floor: '2nd floor' });

        const row = addressRow(address);

        expect(row.details).toBe('Tirana · Home, Apartment 5, 2nd floor');
    });
});

describe('the saved addresses section', () => {
    it('is hidden while the addresses are read', () => {
        const view = profileAddressesView(undefined);

        expect(view.isShown).toBe(false);
    });

    it('is hidden for a signed-out customer', () => {
        const read = fail(AddressesFailure.SignInRequired);

        const view = profileAddressesView(read);

        expect(view).toEqual({ isShown: false, rows: [] });
    });

    it('lists the saved addresses', () => {
        const address = saved({ label: 'Home' });
        const addresses = List([address]);
        const read = succeed(addresses);

        const view = profileAddressesView(read);

        expect(view.isShown).toBe(true);
        expect(view.rows).toHaveLength(1);
    });
});
