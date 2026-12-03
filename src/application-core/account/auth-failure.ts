/** Why the backend refused to send or check a sign-in code (docs/design/modules/account.md). */
export const AuthFailure = {
    /** A new code was asked for less than 30 seconds after the last one was sent. */
    ResendTooSoon: 'signIn.resendTooSoon',
    /** No code was sent to the number, or it was used, so there is nothing to check. */
    NoCodeSent: 'signIn.noCodeSent',
    /** The code is not the one sent; the customer may try again. */
    WrongCode: 'signIn.wrongCode',
    /** The code was sent more than 5 minutes ago; the customer asks for a new one. */
    CodeExpired: 'signIn.codeExpired',
    /** Three wrong tries used the code up; the customer asks for a new one. */
    TooManyTries: 'signIn.tooManyTries',
} as const;

/** One of the values of {@link AuthFailure}. */
export type AuthFailure = (typeof AuthFailure)[keyof typeof AuthFailure];
