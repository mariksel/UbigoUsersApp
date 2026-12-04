import { describe, expect, it } from 'vitest';

import { DummyMobile, dummyNational } from '../../../../domain/system/albania/dummy-phone-numbers';
import { formatNationalNumber, nationalDigits } from './phone-number';

/**
 * A dummy number's parts (FND-104), its 9 digits, and its digits grouped as the app shows them.
 */
const { operator: OPERATOR, block: BLOCK, line: LINE } = DummyMobile.Other;
const NATIONAL = dummyNational(DummyMobile.Other);
const GROUPED = `${OPERATOR} ${BLOCK} ${LINE}`;

describe('nationalDigits', () => {
    it.each([
        [NATIONAL, NATIONAL],
        [GROUPED, NATIONAL],
        [`${OPERATOR}-${BLOCK}-45`, `${OPERATOR}${BLOCK}45`],
        [`${NATIONAL}8`, NATIONAL],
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
        [NATIONAL, GROUPED],
    ])('writes %s as %s', (digits, expected) => {
        const text = formatNationalNumber(digits);

        expect(text).toBe(expected);
    });
});
