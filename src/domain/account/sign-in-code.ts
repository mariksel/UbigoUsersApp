import type { FieldsOf } from '../system/classes/fields-of';
import type { Count } from '../system/math/math';
import { toCount } from '../system/math/math';
import type { Result } from '../system/results/result';
import { fail, succeed } from '../system/results/result';
import { SignInCodeFailure } from './sign-in-code-failure';

const LENGTH = 6;

/** How many digits a sign-in code has (docs/design/modules/account.md). */
export const SIGN_IN_CODE_LENGTH: Count = toCount(LENGTH);

/** Spaces and dashes, which people type or paste between the digits. */
const SEPARATORS = /[\s-]/g;
/** Exactly the code's digits. */
const DIGITS = new RegExp(`^\\d{${LENGTH}}$`);

/** The one-time code sent by SMS to sign in or sign up (FND-9): 6 digits, such as 482913. */
export class SignInCode {
    /** A code from its 6 digits. A malformed one is a bug. */
    static create({ digits }: FieldsOf<SignInCode>): SignInCode {
        if (!DIGITS.test(digits)) {
            throw new RangeError(`Invalid sign-in code: "${digits}".`);
        }
        return new SignInCode(digits);
    }

    /** A code from what a customer typed, with or without spaces; or a typed failure. */
    static parse(text: string): Result<SignInCode, SignInCodeFailure> {
        const digits = text.replace(SEPARATORS, '');
        if (!DIGITS.test(digits)) {
            return fail(SignInCodeFailure.Invalid);
        }
        const code = new SignInCode(digits);
        return succeed(code);
    }

    declare private readonly brand: never;

    private constructor(
        /** The code's 6 digits, such as 482913. */
        readonly digits: string,
    ) {
        Object.freeze(this);
    }

    /** Whether another code is the same. */
    equals(other: SignInCode): boolean {
        return this.digits === other.digits;
    }
}
