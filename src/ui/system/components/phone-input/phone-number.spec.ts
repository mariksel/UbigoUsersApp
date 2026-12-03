import { describe, expect, it } from 'vitest';

import { formatNationalNumber, nationalDigits } from './phone-number';

describe('nationalDigits', () => {
    it.each([
        ['691234567', '691234567'],
        ['69 123 4567', '691234567'],
        ['69-123-45', '6912345'],
        ['6912345678', '691234567'],
        ['abc', ''],
    ])('reads %s as %s', (typed, expected) => {
        const digits = nationalDigits(typed);

        expect(digits).toBe(expected);
    });
});

describe('formatNationalNumber', () => {
    it.each([
        ['', ''],
        ['6', '6'],
        ['69', '69'],
        ['691', '69 1'],
        ['69123', '69 123'],
        ['691234', '69 123 4'],
        ['691234567', '69 123 4567'],
    ])('writes %s as %s', (digits, expected) => {
        const text = formatNationalNumber(digits);

        expect(text).toBe(expected);
    });
});
