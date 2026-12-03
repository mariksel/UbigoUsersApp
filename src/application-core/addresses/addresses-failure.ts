/** Why the backend refused a call about the customer's saved addresses. */
export const AddressesFailure = {
    /** The position is outside the 16 cities: Ubigo does not deliver there yet (REQ-ADDR-5). */
    OutsideCities: 'address.outsideCities',
    /** No saved address of the customer's has the ID. */
    NotFound: 'address.notFound',
    /** No one is signed in, or the session has ended: the addresses stay on the device. */
    SignInRequired: 'address.signInRequired',
} as const;

/** One of the values of {@link AddressesFailure}. */
export type AddressesFailure = (typeof AddressesFailure)[keyof typeof AddressesFailure];
