import type { FieldsOf } from '../system/classes/fields-of';
import type { Address } from './address';
import type { AddressId } from './address-id';

/** An address the customer saved: in the account, or on the device before sign-in (REQ-ADDR-9). */
export class SavedAddress {
    /** A saved address from its ID and details. */
    static create({ id, address }: FieldsOf<SavedAddress>): SavedAddress {
        return new SavedAddress(id, address);
    }

    declare private readonly brand: never;

    private constructor(
        /** Which saved address it is. */
        readonly id: AddressId,
        /** Its details. */
        readonly address: Address,
    ) {
        Object.freeze(this);
    }

    /** This saved address with new details, as editing it gives (REQ-ADDR-8). */
    withAddress(address: Address): SavedAddress {
        return new SavedAddress(this.id, address);
    }
}
