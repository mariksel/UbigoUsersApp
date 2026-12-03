/** Why the details of an address were refused. */
export const AddressFailure = {
    /** The street is empty. */
    StreetMissing: 'address.streetMissing',
    /** The building or house number is empty. */
    NumberMissing: 'address.numberMissing',
    /** A detail is longer than it may be. */
    TooLong: 'address.tooLong',
} as const;

/** One of the values of {@link AddressFailure}. */
export type AddressFailure = (typeof AddressFailure)[keyof typeof AddressFailure];
