import type { AddressOwner } from './address-owner';

/**
 * Who is calling the fake backend about saved addresses: the signed-in customer, as an HTTP
 * adapter would send their session. Addresses does not use Account, so the composition root
 * binds it to the session kept on the device.
 */
export abstract class AddressesCaller {
    /** The signed-in customer, or undefined when no one is signed in. */
    abstract owner(): Promise<AddressOwner | undefined>;
}
