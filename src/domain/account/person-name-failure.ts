/** Why a customer's name was refused. */
export const PersonNameFailure = {
    /** The first name is empty. */
    FirstMissing: 'name.firstMissing',
    /** The last name is empty. */
    LastMissing: 'name.lastMissing',
    /** A name is longer than 50 characters. */
    TooLong: 'name.tooLong',
} as const;

/** One of the values of {@link PersonNameFailure}. */
export type PersonNameFailure = (typeof PersonNameFailure)[keyof typeof PersonNameFailure];
