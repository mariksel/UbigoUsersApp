import { describe, expect, it } from 'vitest';

import { City } from '../system/albania/city';
import { GeoPoint } from '../system/places/geo-point';
import type { IAddressInput } from './address';
import { Address } from './address';
import { AddressFailure } from './address-failure';
import { toAddressId } from './address-id';
import { toIdempotencyKey } from '../system/ids/idempotency-key';
import { SavedAddress } from './saved-address';

const POSITION = GeoPoint.at(41.3221, 19.8127);

const HOME: IAddressInput = {
    position: POSITION,
    city: City.Tirana,
    street: ' Rruga Myslym Shyri ',
    houseNumber: '24',
    floor: '2nd floor',
    apartment: ' 5 ',
    instructions: '',
    label: 'Home',
};

/** An address from input that must be valid. */
function parsed(input: IAddressInput): Address {
    const result = Address.parse(input);
    if (!result.isOk) {
        throw new Error(`Expected an address, not ${result.code}.`);
    }
    return result.value;
}

describe('an address', () => {
    it('is read from what the customer typed, trimmed, with empty details left out', () => {
        const address = parsed(HOME);

        expect(address).toMatchObject({
            position: POSITION,
            city: City.Tirana,
            street: 'Rruga Myslym Shyri',
            houseNumber: '24',
            floor: '2nd floor',
            apartment: '5',
            instructions: null,
            label: 'Home',
        });
    });

    it.each([
        ['no street', { street: '  ' }, AddressFailure.StreetMissing],
        ['no number', { houseNumber: '' }, AddressFailure.NumberMissing],
        ['a long street', { street: 'R'.repeat(101) }, AddressFailure.TooLong],
        ['a long number', { houseNumber: '1'.repeat(21) }, AddressFailure.TooLong],
        ['a long floor', { floor: '1'.repeat(21) }, AddressFailure.TooLong],
        ['a long apartment', { apartment: '1'.repeat(21) }, AddressFailure.TooLong],
        ['long instructions', { instructions: 'x'.repeat(301) }, AddressFailure.TooLong],
        ['a long label', { label: 'x'.repeat(31) }, AddressFailure.TooLong],
    ])('is refused with %s', (_case, change, failure) => {
        const input = { ...HOME, ...change };

        const result = Address.parse(input);

        expect(result).toEqual({ isOk: false, code: failure });
    });

    it.each([
        ['an empty street', { street: '' }],
        ['an untrimmed number', { houseNumber: ' 24' }],
        ['an empty floor', { floor: '' }],
        ['a long label', { label: 'x'.repeat(31) }],
    ])('throws when made with %s, a bug', (_case, change) => {
        const { position, city, street, houseNumber, floor, apartment, instructions, label } =
            parsed(HOME);
        const kept = {
            position,
            city,
            street,
            houseNumber,
            floor,
            apartment,
            instructions,
            label,
        };
        const fields = { ...kept, ...change };

        const create = (): Address => Address.create(fields);

        expect(create).toThrow(RangeError);
    });

    it.each([
        ['the same', {}, true],
        [
            'in other case, with other label and instructions',
            { street: 'RRUGA MYSLYM SHYRI', label: 'Work', instructions: 'Ring twice' },
            true,
        ],
        ['another number', { houseNumber: '26' }, false],
        ['another floor', { floor: '' }, false],
        ['another apartment', { apartment: '6' }, false],
        ['another city', { city: City.Durres }, false],
    ])('compares with %s place', (_case, change, isSame) => {
        const address = parsed(HOME);
        const input = { ...HOME, ...change };
        const other = parsed(input);

        const isSamePlace = address.isSamePlaceAs(other);

        expect(isSamePlace).toBe(isSame);
    });
});

describe('a saved address', () => {
    it('takes new details, keeping its ID', () => {
        const address = parsed(HOME);
        const id = toAddressId('home');
        const saved = SavedAddress.create({ id, address });
        const input = { ...HOME, label: 'Work' };
        const edited = parsed(input);

        const changed = saved.withAddress(edited);

        expect(changed.id).toBe(id);
        expect(changed.address.label).toBe('Work');
        expect(saved.address.label).toBe('Home');
    });

    it('is saved with an idempotency key', () => {
        const key = toIdempotencyKey('8a6d0c3e-1f2b-4c5d-9e8f-0a1b2c3d4e5f');

        expect(key).toBe('8a6d0c3e-1f2b-4c5d-9e8f-0a1b2c3d4e5f');
    });
});
