import type { FieldsOf } from '../system/classes/fields-of';
import type { Result } from '../system/results/result';
import { fail, succeed } from '../system/results/result';
import { PersonNameFailure } from './person-name-failure';

/** The longest first or last name, in characters. */
export const NAME_MAX_LENGTH = 50;

const isWellFormed = (name: string): boolean =>
    name !== '' && name === name.trim() && name.length <= NAME_MAX_LENGTH;

/**
 * A customer's first and last name, given once after the first code is verified, so the driver
 * and support can address them (REQ-SIGN-7). The customer can change it (REQ-PROF-1).
 */
export class PersonName {
    /** A name from its parts, each trimmed and from 1 to 50 characters. A bad one is a bug. */
    static create({ firstName, lastName }: FieldsOf<PersonName>): PersonName {
        if (!isWellFormed(firstName) || !isWellFormed(lastName)) {
            throw new RangeError(`Invalid name: "${firstName}" "${lastName}".`);
        }
        return new PersonName(firstName, lastName);
    }

    /** A name from what the customer typed, trimmed; or a typed failure for the first problem. */
    static parse(firstName: string, lastName: string): Result<PersonName, PersonNameFailure> {
        const first = firstName.trim();
        const last = lastName.trim();
        if (first === '') {
            return fail(PersonNameFailure.FirstMissing);
        }
        if (last === '') {
            return fail(PersonNameFailure.LastMissing);
        }
        if (first.length > NAME_MAX_LENGTH || last.length > NAME_MAX_LENGTH) {
            return fail(PersonNameFailure.TooLong);
        }
        const name = new PersonName(first, last);
        return succeed(name);
    }

    declare private readonly brand: never;

    private constructor(
        /** The first name, such as Demo. */
        readonly firstName: string,
        /** The last name, such as Customer. */
        readonly lastName: string,
    ) {
        Object.freeze(this);
    }

    /** The whole name, first then last: Demo Customer. */
    full(): string {
        return `${this.firstName} ${this.lastName}`;
    }

    /** Whether another name is the same. */
    equals(other: PersonName): boolean {
        return this.firstName === other.firstName && this.lastName === other.lastName;
    }
}
