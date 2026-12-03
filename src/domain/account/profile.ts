import type { PhoneNumber } from '../system/albania/phone-number';
import type { FieldsOf } from '../system/classes/fields-of';
import type { CustomerId } from './customer-id';
import type { PersonName } from './person-name';

/**
 * A customer's account details: who they are, the phone number they sign in with, which cannot
 * change (REQ-PROF-2), and their name, which is null until they give it after the first code
 * (REQ-SIGN-7).
 */
export class Profile {
    /** A profile from its fields. */
    static create({ customerId, phoneNumber, name }: FieldsOf<Profile>): Profile {
        return new Profile(customerId, phoneNumber, name);
    }

    declare private readonly brand: never;

    private constructor(
        /** The customer's account. */
        readonly customerId: CustomerId,
        /** The number the customer signs in with. */
        readonly phoneNumber: PhoneNumber,
        /** The customer's name, or null until it is given. */
        readonly name: PersonName | null,
    ) {
        Object.freeze(this);
    }

    /** Whether the customer has still to give a name, as a new customer does. */
    isNameMissing(): boolean {
        return this.name === null;
    }

    /** This profile with a new name. */
    withName(name: PersonName): Profile {
        return new Profile(this.customerId, this.phoneNumber, name);
    }
}
