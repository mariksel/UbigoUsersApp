/** Why text was refused as a phone number. */
export const PhoneNumberFailure = {
    /** The text is not an Albanian mobile number, +355 6x xxx xxxx. */
    Invalid: 'phoneNumber.invalid',
} as const;

/** One of the values of {@link PhoneNumberFailure}. */
export type PhoneNumberFailure = (typeof PhoneNumberFailure)[keyof typeof PhoneNumberFailure];
