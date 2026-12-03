/** Why text was refused as a sign-in code. */
export const SignInCodeFailure = {
    /** The text is not the code's 6 digits. */
    Invalid: 'signInCode.invalid',
} as const;

/** One of the values of {@link SignInCodeFailure}. */
export type SignInCodeFailure = (typeof SignInCodeFailure)[keyof typeof SignInCodeFailure];
