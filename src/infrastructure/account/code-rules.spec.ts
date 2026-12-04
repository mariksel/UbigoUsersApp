import { describe, expect, it } from 'vitest';

import { AuthFailure } from '../../application-core/account/auth-failure';
import { SignInCode } from '../../domain/account/sign-in-code';
import { PhoneNumber } from '../../domain/system/albania/phone-number';
import { dummyInternational, DummyMobile } from '../../domain/system/albania/dummy-phone-numbers';
import { deepFrozen } from '../../domain/system/classes/deep-freeze.testing';
import { Duration } from '../../domain/system/time/duration';
import { Instant } from '../../domain/system/time/instant';
import type { IPendingCode } from './code-rules';
import { canSendCode, checkCode, codeRequestOf, sentCode } from './code-rules';

const PHONE = PhoneNumber.create({ international: dummyInternational(DummyMobile.DemoCustomer) });
const CODE = SignInCode.create({ digits: '482913' });
const WRONG = SignInCode.create({ digits: '111111' });
const SENT_AT = Instant.ofEpochMilliseconds(1_000_000);

function after(seconds: number): Instant {
    const duration = Duration.ofSeconds(seconds);
    return SENT_AT.plus(duration);
}

function pendingWith(wrongTries: number): IPendingCode {
    const pending = sentCode(PHONE, CODE, SENT_AT);
    return deepFrozen({ ...pending, wrongTries });
}

describe('sending a sign-in code', () => {
    it('is allowed when none is pending', () => {
        const now = after(0);

        const canSend = canSendCode(undefined, now);

        expect(canSend).toBe(true);
    });

    it.each([
        [0, false],
        [29.999, false],
        [30, true],
        [600, true],
    ])('%s s after the last is allowed: %s', (seconds, isAllowed) => {
        const pending = pendingWith(0);
        const now = after(seconds);

        const canSend = canSendCode(pending, now);

        expect(canSend).toBe(isAllowed);
    });

    it('reports when the code expires and when a new one can be asked for', () => {
        const pending = pendingWith(0);

        const request = codeRequestOf(pending);

        expect(request.phoneNumber).toBe(PHONE);
        expect(request.sentAt).toBe(SENT_AT);
        const expiresAt = after(300);
        const canResendAt = after(30);
        expect(request.expiresAt).toEqual(expiresAt);
        expect(request.canResendAt).toEqual(canResendAt);
    });
});

describe('checking a sign-in code', () => {
    it('refuses a code when none was sent', () => {
        const now = after(1);

        const check = checkCode(undefined, CODE, now);

        expect(check).toEqual({ failure: AuthFailure.NoCodeSent, pending: undefined });
    });

    it('accepts the right code and uses it', () => {
        const pending = pendingWith(0);
        const now = after(299.999);

        const check = checkCode(pending, CODE, now);

        expect(check).toEqual({ failure: null, pending: undefined });
    });

    it('refuses the right code after 5 minutes', () => {
        const pending = pendingWith(0);
        const now = after(300);

        const check = checkCode(pending, CODE, now);

        expect(check).toEqual({ failure: AuthFailure.CodeExpired, pending });
    });

    it.each([
        [0, AuthFailure.WrongCode],
        [1, AuthFailure.WrongCode],
        [2, AuthFailure.TooManyTries],
    ])('after %s wrong tries, refuses a wrong code with %s and counts it', (tries, failure) => {
        const pending = pendingWith(tries);
        const now = after(10);

        const check = checkCode(pending, WRONG, now);

        expect(check.failure).toBe(failure);
        expect(check.pending?.wrongTries).toBe(tries + 1);
    });

    it('refuses even the right code once 3 wrong tries used it up', () => {
        const pending = pendingWith(3);
        const now = after(10);

        const check = checkCode(pending, CODE, now);

        expect(check).toEqual({ failure: AuthFailure.TooManyTries, pending });
    });
});
