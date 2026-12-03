import type { SignInCode } from '../../domain/account/sign-in-code';
import type { PhoneNumber } from '../../domain/system/albania/phone-number';
import { Duration } from '../../domain/system/time/duration';
import type { Instant } from '../../domain/system/time/instant';
import { AuthFailure } from '../../application-core/account/auth-failure';
import type { ICodeRequest } from '../../application-core/account/code-request';

/*
 * The fake backend's rules for sign-in codes (docs/design/modules/account.md): pure functions of
 * the pending code and the clock's now. They are the server's rules, so they stay here, out of
 * the core, and go when the HTTP adapter replaces the fake.
 */

const CODE_LIFETIME_MINUTES = 5;
const RESEND_WAIT_SECONDS = 30;

/** How long a code is accepted after it is sent. */
export const CODE_LIFETIME = Duration.ofMinutes(CODE_LIFETIME_MINUTES);
/** How long after sending a code a new one can be asked for. */
export const RESEND_WAIT = Duration.ofSeconds(RESEND_WAIT_SECONDS);
/** How many wrong tries use a code up. */
export const WRONG_TRIES_ALLOWED = 3;

/** A code sent to a number and not yet used: kept in the fake's memory, never stored. */
export interface IPendingCode {
    /** The number it was sent to. */
    readonly phoneNumber: PhoneNumber;
    /** The code. */
    readonly code: SignInCode;
    /** When it was sent. */
    readonly sentAt: Instant;
    /** How many wrong codes were tried against it. */
    readonly wrongTries: number;
}

/** Why a code did not sign in, as the rules decide. */
export type CodeFailure =
    | typeof AuthFailure.NoCodeSent
    | typeof AuthFailure.WrongCode
    | typeof AuthFailure.CodeExpired
    | typeof AuthFailure.TooManyTries;

/** What checking a code came to. */
export interface ICodeCheck {
    /** Why the code was refused, or null when it is right. */
    readonly failure: CodeFailure | null;
    /** The pending code after the check: with one more wrong try, or undefined once right. */
    readonly pending: IPendingCode | undefined;
}

/** When a new code may be sent after a pending one. */
const resendTime = (pending: IPendingCode): Instant => pending.sentAt.plus(RESEND_WAIT);

/** When a pending code stops being accepted. */
const expiryTime = (pending: IPendingCode): Instant => pending.sentAt.plus(CODE_LIFETIME);

/** Whether a new code may be sent, given the one pending for the number, if any. */
export function canSendCode(pending: IPendingCode | undefined, now: Instant): boolean {
    if (pending === undefined) {
        return true;
    }
    const resendAt = resendTime(pending);
    return now.isAtOrAfter(resendAt);
}

/** A code just sent, with no wrong tries. */
export function sentCode(phoneNumber: PhoneNumber, code: SignInCode, now: Instant): IPendingCode {
    const pending: IPendingCode = { phoneNumber, code, sentAt: now, wrongTries: 0 };
    return Object.freeze(pending);
}

/** A pending code's timing, as the backend reports it to the app. */
export function codeRequestOf(pending: IPendingCode): ICodeRequest {
    const request: ICodeRequest = {
        phoneNumber: pending.phoneNumber,
        sentAt: pending.sentAt,
        expiresAt: expiryTime(pending),
        canResendAt: resendTime(pending),
    };
    return Object.freeze(request);
}

const refused = (failure: CodeFailure, pending: IPendingCode | undefined): ICodeCheck =>
    Object.freeze({ failure, pending });

/** A wrong try against a pending code: refused, and the third uses the code up. */
function wrongTry(pending: IPendingCode): ICodeCheck {
    const wrongTries = pending.wrongTries + 1;
    const tried: IPendingCode = Object.freeze({ ...pending, wrongTries });
    const failure =
        wrongTries >= WRONG_TRIES_ALLOWED ? AuthFailure.TooManyTries : AuthFailure.WrongCode;
    return refused(failure, tried);
}

/**
 * Checks a code against the one pending for its number. Nothing pending refuses it; a code used up
 * by wrong tries, or past its lifetime, refuses even the right code; a wrong code counts a try.
 * The right code is used, and nothing stays pending.
 */
export function checkCode(
    pending: IPendingCode | undefined,
    code: SignInCode,
    now: Instant,
): ICodeCheck {
    if (pending === undefined) {
        return refused(AuthFailure.NoCodeSent, undefined);
    }
    if (pending.wrongTries >= WRONG_TRIES_ALLOWED) {
        return refused(AuthFailure.TooManyTries, pending);
    }
    const expiresAt = expiryTime(pending);
    if (now.isAtOrAfter(expiresAt)) {
        return refused(AuthFailure.CodeExpired, pending);
    }
    if (!pending.code.equals(code)) {
        return wrongTry(pending);
    }
    return Object.freeze({ failure: null, pending: undefined });
}
