import type { FieldsOf } from '../classes/fields-of';
import type { Result } from '../results/result';
import { fail, succeed } from '../results/result';
import { PhoneNumberFailure } from './phone-number-failure';

/** Albania's country calling code, which every phone number in the app has. */
export const ALBANIA_PREFIX = '+355';

/** Spaces, dashes, dots and brackets, which people type between digits. */
const SEPARATORS = /[\s().-]/g;
/**
 * An Albanian mobile number, 6 then 8 digits, after the country code in any usual form (+355,
 * 00355 or 355), the national trunk 0, or nothing.
 */
const MOBILE = /^(?:\+355|00355|355|0)?(6\d{8})$/;
/** A number as it is kept: the country code, then the mobile number's 9 digits. */
const KEPT = /^\+3556\d{8}$/;
/** The mobile number's parts as they are shown: 6x xxx xxxx. */
const SHOWN_PARTS = /^(\d{2})(\d{3})(\d{4})$/;

/**
 * An Albanian mobile number, which receives the sign-in code by SMS, kept with its +355 prefix
 * in the backend's form, such as +3556xxxxxxxx (docs/design/modules/system.md).
 */
export class PhoneNumber {
    /** A phone number as it is kept, such as +3556xxxxxxxx. A malformed one is a bug. */
    static create({ international }: FieldsOf<PhoneNumber>): PhoneNumber {
        if (!KEPT.test(international)) {
            throw new RangeError(`Invalid phone number: "${international}".`);
        }
        return new PhoneNumber(international);
    }

    /**
     * A phone number from what a customer typed, with or without +355, spaces or dashes; or a
     * typed failure when it is not an Albanian mobile number.
     */
    static parse(text: string): Result<PhoneNumber, PhoneNumberFailure> {
        const compact = text.replace(SEPARATORS, '');
        const national = MOBILE.exec(compact)?.[1];
        if (national === undefined) {
            return fail(PhoneNumberFailure.Invalid);
        }
        const phoneNumber = new PhoneNumber(`${ALBANIA_PREFIX}${national}`);
        return succeed(phoneNumber);
    }

    declare private readonly brand: never;

    private constructor(
        /** The number with its country code and no spaces, such as +3556xxxxxxxx. */
        readonly international: string,
    ) {
        Object.freeze(this);
    }

    /** The 9 digits after +355, such as 6xxxxxxxx, as the customer types them. */
    national(): string {
        return this.international.slice(ALBANIA_PREFIX.length);
    }

    /** The number as the app shows it, such as +355 6x xxx xxxx. */
    format(): string {
        const national = this.national();
        const shown = national.replace(SHOWN_PARTS, '$1 $2 $3');
        return `${ALBANIA_PREFIX} ${shown}`;
    }

    /** Whether another phone number is the same. */
    equals(other: PhoneNumber): boolean {
        return this.international === other.international;
    }
}
