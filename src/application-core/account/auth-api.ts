import type { SignInCode } from '../../domain/account/sign-in-code';
import type { PhoneNumber } from '../../domain/system/albania/phone-number';
import type { NetworkFailure } from '../../domain/system/results/network-failure';
import type { Result } from '../../domain/system/results/result';
import type { AccountFailure } from './account-failure';
import type { AuthFailure } from './auth-failure';
import type { ICodeRequest } from './code-request';
import type { ISignIn } from './sign-in';

/** Why a code could not be sent. */
export type RequestCodeFailure = typeof AuthFailure.ResendTooSoon | NetworkFailure;

/** Why a code did not sign the customer in. */
export type VerifyCodeFailure =
    | typeof AuthFailure.NoCodeSent
    | typeof AuthFailure.WrongCode
    | typeof AuthFailure.CodeExpired
    | typeof AuthFailure.TooManyTries
    | NetworkFailure;

/** Why signing out failed at the backend. */
export type SignOutFailure = typeof AccountFailure.SessionEnded | NetworkFailure;

/**
 * The backend's sign-in, by phone number and a one-time SMS code (FND-9): sign-up and sign-in are
 * one flow, and a number with no account gets one once its code is verified. The fake is
 * `FakeAuthApi`, which shows the code through the `SmsInbox` (docs/design/modules/account.md).
 */
export abstract class AuthApi {
    /** Sends a new code to a number by SMS. Asking again before the resend time is refused. */
    abstract requestCode(
        phoneNumber: PhoneNumber,
    ): Promise<Result<ICodeRequest, RequestCodeFailure>>;

    /** Checks the code sent to a number and, when it is right, signs the customer in. */
    abstract verifyCode(
        phoneNumber: PhoneNumber,
        code: SignInCode,
    ): Promise<Result<ISignIn, VerifyCodeFailure>>;

    /** Ends the signed-in session at the backend. */
    abstract signOut(): Promise<Result<null, SignOutFailure>>;
}
