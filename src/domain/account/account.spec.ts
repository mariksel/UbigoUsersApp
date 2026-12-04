import { describe, expect, it } from 'vitest';

import { PhoneNumber } from '../system/albania/phone-number';
import { dummyInternational, DummyMobile } from '../system/albania/dummy-phone-numbers';
import { Instant } from '../system/time/instant';
import { toCustomerId } from './customer-id';
import { PersonName } from './person-name';
import { PersonNameFailure } from './person-name-failure';
import { Profile } from './profile';
import { Session } from './session';
import { toSessionId } from './session-id';
import { SIGN_IN_CODE_LENGTH, SignInCode } from './sign-in-code';
import { SignInCodeFailure } from './sign-in-code-failure';

const PHONE = PhoneNumber.create({ international: dummyInternational(DummyMobile.DemoCustomer) });
const CUSTOMER = toCustomerId('demo-customer');

describe('a sign-in code', () => {
    it('has 6 digits', () => {
        const length = SIGN_IN_CODE_LENGTH;

        expect(length).toBe(6);
    });

    it.each(['482913', ' 482 913 ', '482-913'])('is read from "%s"', (text) => {
        const result = SignInCode.parse(text);

        expect(result).toMatchObject({ isOk: true, value: { digits: '482913' } });
    });

    it.each(['', '48291', '4829134', '48291a'])('is refused from "%s"', (text) => {
        const result = SignInCode.parse(text);

        expect(result).toEqual({ isOk: false, code: SignInCodeFailure.Invalid });
    });

    it('is made from its digits', () => {
        const code = SignInCode.create({ digits: '000123' });

        expect(code.digits).toBe('000123');
    });

    it('throws for malformed digits, which are a bug', () => {
        const create = (): SignInCode => SignInCode.create({ digits: '12' });

        expect(create).toThrow(RangeError);
    });

    it.each([
        ['482913', true],
        ['482914', false],
    ])('compares with %s', (digits, isSame) => {
        const code = SignInCode.create({ digits: '482913' });
        const other = SignInCode.create({ digits });

        const isEqual = code.equals(other);

        expect(isEqual).toBe(isSame);
    });

    it('cannot be changed', () => {
        const code = SignInCode.create({ digits: '482913' });

        const isFrozen = Object.isFrozen(code);

        expect(isFrozen).toBe(true);
    });
});

describe("a customer's name", () => {
    it('is trimmed', () => {
        const result = PersonName.parse('  Demo ', ' Customer  ');

        expect(result).toMatchObject({
            isOk: true,
            value: { firstName: 'Demo', lastName: 'Customer' },
        });
    });

    it.each([
        ['', 'Customer', PersonNameFailure.FirstMissing],
        ['  ', 'Customer', PersonNameFailure.FirstMissing],
        ['Demo', ' ', PersonNameFailure.LastMissing],
        ['D'.repeat(51), 'Customer', PersonNameFailure.TooLong],
        ['Demo', 'C'.repeat(51), PersonNameFailure.TooLong],
    ])('"%s" "%s" is refused with %s', (first, last, failure) => {
        const result = PersonName.parse(first, last);

        expect(result).toEqual({ isOk: false, code: failure });
    });

    it('takes 50 characters', () => {
        const first = 'D'.repeat(50);

        const result = PersonName.parse(first, 'Customer');

        expect(result.isOk).toBe(true);
    });

    it('reads as a whole', () => {
        const name = PersonName.create({ firstName: 'Demo', lastName: 'Customer' });

        const full = name.full();

        expect(full).toBe('Demo Customer');
    });

    it.each([
        ['', 'Customer'],
        [' Demo', 'Customer'],
        ['Demo', 'C'.repeat(51)],
    ])('throws when made from "%s" "%s", a bug', (firstName, lastName) => {
        const create = (): PersonName => PersonName.create({ firstName, lastName });

        expect(create).toThrow(RangeError);
    });

    it.each([
        ['Demo', 'Customer', true],
        ['Demo', 'Other', false],
        ['Other', 'Customer', false],
    ])('compares with %s %s', (firstName, lastName, isSame) => {
        const name = PersonName.create({ firstName: 'Demo', lastName: 'Customer' });
        const other = PersonName.create({ firstName, lastName });

        const isEqual = name.equals(other);

        expect(isEqual).toBe(isSame);
    });
});

describe('a profile', () => {
    it('misses a name until one is given', () => {
        const profile = Profile.create({ customerId: CUSTOMER, phoneNumber: PHONE, name: null });

        const isMissing = profile.isNameMissing();

        expect(isMissing).toBe(true);
    });

    it('takes a name, keeping the rest', () => {
        const profile = Profile.create({ customerId: CUSTOMER, phoneNumber: PHONE, name: null });
        const name = PersonName.create({ firstName: 'Demo', lastName: 'Customer' });

        const named = profile.withName(name);

        const isMissing = named.isNameMissing();
        expect(isMissing).toBe(false);
        expect(named).toMatchObject({ customerId: CUSTOMER, phoneNumber: PHONE, name });
        expect(profile.name).toBeNull();
    });
});

describe('a session', () => {
    it('holds who signed in, and when', () => {
        const startedAt = Instant.ofEpochMilliseconds(1000);

        const sessionId = toSessionId('session-1');

        const session = Session.create({
            sessionId,
            customerId: CUSTOMER,
            phoneNumber: PHONE,
            startedAt,
        });

        const isFrozen = Object.isFrozen(session);
        expect(session).toMatchObject({ sessionId: 'session-1', customerId: CUSTOMER, startedAt });
        expect(isFrozen).toBe(true);
    });
});
