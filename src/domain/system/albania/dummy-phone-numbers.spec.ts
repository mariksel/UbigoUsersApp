import { describe, expect, it } from 'vitest';

import { DummyMobile, dummyInternational, dummyNational, dummyShown } from './dummy-phone-numbers';
import { PhoneNumber } from './phone-number';

/** Every dummy number the sample data and the tests share. */
const MOBILES = Object.values(DummyMobile);

describe('a dummy mobile number', () => {
    it.each(MOBILES)('is a valid Albanian mobile number: %o', (mobile) => {
        const national = dummyNational(mobile);
        const international = dummyInternational(mobile);

        const result = PhoneNumber.parse(national);

        expect(result).toMatchObject({ isOk: true, value: { international } });
    });

    it('is shown as the app shows a phone number', () => {
        const phoneNumber = PhoneNumber.create({
            international: dummyInternational(DummyMobile.Other),
        });

        const shown = dummyShown(DummyMobile.Other);
        const formatted = phoneNumber.format();

        expect(shown).toBe(formatted);
    });

    it('cannot be changed', () => {
        const isFrozen = Object.values(DummyMobile).every((mobile) => Object.isFrozen(mobile));

        expect(isFrozen).toBe(true);
    });
});
