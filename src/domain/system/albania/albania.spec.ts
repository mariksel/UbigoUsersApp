import { describe, expect, it } from 'vitest';

import { CITIES, City, parseCity } from './city';
import { CityFailure } from './city-failure';
import { ALBANIA_PREFIX, PhoneNumber } from './phone-number';
import { PhoneNumberFailure } from './phone-number-failure';
import { DummyMobile, dummyInternational, dummyNational, dummyShown } from './dummy-phone-numbers';

/** The parts of the dummy number the parsing tests type in many forms (FND-104). */
const { operator: OPERATOR, block: BLOCK, line: LINE } = DummyMobile.Other;
/** Its 9 national digits. */
const NATIONAL = dummyNational(DummyMobile.Other);
/** Its kept form, with +355. */
const KEPT = dummyInternational(DummyMobile.Other);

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
        KEPT,
        dummyShown(DummyMobile.Other),
        `00355 ${OPERATOR} ${BLOCK} ${LINE}`,
        `355${NATIONAL}`,
        `0${OPERATOR} ${BLOCK} ${LINE}`,
        NATIONAL,
        `67-${BLOCK}-${LINE}`,
        `(068) ${BLOCK}.${LINE}`,
        ` 66 ${BLOCK} ${LINE} `,
    ])('is accepted from "%s"', (text) => {
        const result = PhoneNumber.parse(text);

        expect(result.isOk).toBe(true);
    });

    it.each([
        [dummyShown(DummyMobile.Other), KEPT],
        [`067${BLOCK}${LINE}`, `${ALBANIA_PREFIX}67${BLOCK}${LINE}`],
        [`68${BLOCK}${LINE}`, `${ALBANIA_PREFIX}68${BLOCK}${LINE}`],
    ])('keeps "%s" with +355 as %s', (text, expected) => {
        const result = PhoneNumber.parse(text);

        expect(result).toMatchObject({ isOk: true, value: { international: expected } });
    });

    it.each([
        '',
        '+355',
        `${OPERATOR}${BLOCK}456`,
        `${NATIONAL}8`,
        `${ALBANIA_PREFIX} 4 ${BLOCK} ${LINE}`,
        `04${BLOCK}${LINE}`,
        `+383 44 ${BLOCK} 456`,
        `+39 ${OPERATOR} ${BLOCK} ${LINE}`,
        `${ALBANIA_PREFIX} ${OPERATOR} ${BLOCK} 456a`,
        `0355${NATIONAL}`,
    ])('is refused from "%s" with a typed failure', (text) => {
        const result = PhoneNumber.parse(text);

        expect(result).toEqual({ isOk: false, code: PhoneNumberFailure.Invalid });
    });

    it('is shown as +355 6x xxx xxxx, and gives its national digits', () => {
        const demo = DummyMobile.DemoCustomer;
        const phoneNumber = PhoneNumber.create({ international: dummyInternational(demo) });

        const shown = phoneNumber.format();
        const national = phoneNumber.national();

        expect(shown).toBe(`${ALBANIA_PREFIX} ${demo.operator} ${demo.block} ${demo.line}`);
        expect(national).toBe(`${demo.operator}${demo.block}${demo.line}`);
    });

    it('is rebuilt from the form it is kept in, and cannot change', () => {
        const phoneNumber = PhoneNumber.create({ international: KEPT });

        const isFrozen = Object.isFrozen(phoneNumber);

        expect(phoneNumber.international).toBe(KEPT);
        expect(isFrozen).toBe(true);
    });

    it.each([NATIONAL, dummyShown(DummyMobile.Other), `${ALBANIA_PREFIX}42${BLOCK}${LINE}`])(
        'refuses to rebuild from "%s", which is not the kept form',
        (international) => {
            const making = (): PhoneNumber => PhoneNumber.create({ international });

            expect(making).toThrow(RangeError);
        },
    );

    it.each<[string, boolean]>([
        [`0${OPERATOR} ${BLOCK} ${LINE}`, true],
        [`0${OPERATOR} ${BLOCK} 4568`, false],
    ])(
        'says whether "%s" is the same number as the dummy one ending 4567: %s',
        (text, isExpected) => {
            const phoneNumber = PhoneNumber.create({ international: KEPT });
            const other = parsed(text);

            const isSame = phoneNumber.equals(other);

            expect(isSame).toBe(isExpected);
        },
    );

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
