import { describe, expect, it } from 'vitest';

import { CITIES, City, parseCity } from './city';
import { CityFailure } from './city-failure';
import { ALBANIA_PREFIX, PhoneNumber } from './phone-number';
import { PhoneNumberFailure } from './phone-number-failure';

/** The phone number text gives, which must be valid. */
function parsed(text: string): PhoneNumber {
    const result = PhoneNumber.parse(text);
    if (!result.isOk) {
        throw new Error(`Expected a valid phone number: "${text}".`);
    }
    return result.value;
}

describe('an Albanian phone number', () => {
    it.each([
        '+355691234567',
        '+355 69 123 4567',
        '00355 69 123 4567',
        '355691234567',
        '069 123 4567',
        '691234567',
        '67-123-4567',
        '(068) 123.4567',
        ' 66 123 4567 ',
    ])('is accepted from "%s"', (text) => {
        const result = PhoneNumber.parse(text);

        expect(result.isOk).toBe(true);
    });

    it.each([
        ['+355 69 123 4567', '+355691234567'],
        ['0671234567', '+355671234567'],
        ['681234567', '+355681234567'],
    ])('keeps "%s" with +355 as %s', (text, expected) => {
        const result = PhoneNumber.parse(text);

        expect(result).toMatchObject({ isOk: true, value: { international: expected } });
    });

    it.each([
        '',
        '+355',
        '69123456',
        '6912345678',
        '+355 4 222 3333',
        '042223333',
        '+383 44 123 456',
        '+39 69 123 4567',
        '+355 69 123 456a',
        '0355691234567',
    ])('is refused from "%s" with a typed failure', (text) => {
        const result = PhoneNumber.parse(text);

        expect(result).toEqual({ isOk: false, code: PhoneNumberFailure.Invalid });
    });

    it('is shown as +355 6x xxx xxxx, and gives its national digits', () => {
        const phoneNumber = PhoneNumber.create({ international: '+355690000001' });

        const shown = phoneNumber.format();
        const national = phoneNumber.national();

        expect(shown).toBe('+355 69 000 0001');
        expect(national).toBe('690000001');
    });

    it('is rebuilt from the form it is kept in, and cannot change', () => {
        const phoneNumber = PhoneNumber.create({ international: '+355691234567' });

        const isFrozen = Object.isFrozen(phoneNumber);

        expect(phoneNumber.international).toBe('+355691234567');
        expect(isFrozen).toBe(true);
    });

    it.each(['691234567', '+355 69 123 4567', '+355421234567'])(
        'refuses to rebuild from "%s", which is not the kept form',
        (international) => {
            const making = (): PhoneNumber => PhoneNumber.create({ international });

            expect(making).toThrow(RangeError);
        },
    );

    it.each<[string, boolean]>([
        ['069 123 4567', true],
        ['069 123 4568', false],
    ])('says whether "%s" is the same number as +355691234567: %s', (text, isExpected) => {
        const phoneNumber = PhoneNumber.create({ international: '+355691234567' });
        const other = parsed(text);

        const isSame = phoneNumber.equals(other);

        expect(isSame).toBe(isExpected);
    });

    it('has the prefix +355', () => {
        expect(ALBANIA_PREFIX).toBe('+355');
    });
});

describe('the Albanian cities', () => {
    it('are the 16 on the requirements page, in its order', () => {
        const names = [...CITIES];

        expect(names).toEqual([
            'Tirana',
            'Durrës',
            'Shkodër',
            'Elbasan',
            'Vlorë',
            'Korçë',
            'Fier',
            'Berat',
            'Lushnjë',
            'Pogradec',
            'Kukës',
            'Lezhë',
            'Krujë',
            'Sarandë',
            'Gjirokastër',
            'Dibër',
        ]);
    });

    it('cannot change', () => {
        const isFrozen = Object.isFrozen(CITIES);

        expect(isFrozen).toBe(true);
    });

    it.each<[string, City]>([
        ['Tirana', City.Tirana],
        ['tirana', City.Tirana],
        [' DURRËS ', City.Durres],
        ['gjirokastër', City.Gjirokaster],
        ['Korçë', City.Korce],
    ])('accept "%s" as %s', (name, expected) => {
        const result = parseCity(name);

        expect(result).toEqual({ isOk: true, value: expected });
    });

    it.each(['', 'Paris', 'Durres', 'Prishtinë'])('refuse "%s" with a typed failure', (name) => {
        const result = parseCity(name);

        expect(result).toEqual({ isOk: false, code: CityFailure.Unknown });
    });
});
