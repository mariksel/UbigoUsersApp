import type { BrandedId } from '../../../domain/system/ids/branded-id';
import { toBrandedId } from '../../../domain/system/ids/branded-id';
import type { Count, Fraction } from '../../../domain/system/math/math';
import { toCount } from '../../../domain/system/math/math';
import { refuse } from '../../../domain/system/validation/refuse';

const DECIMAL = 10;
const HEX = 16;
/** A UUID's hexadecimal digits, and where its dashes and fixed digits go. */
const UUID_DIGITS = 32;
const UUID_GROUPS = /^(.{8})(.{4})(.{4})(.{4})(.{12})$/;
const UUID_VERSION_DIGIT = 12;
const UUID_VARIANT_DIGIT = 16;
/** A version 4 UUID's variant digit is one of 8, 9, a and b. */
const UUID_VARIANT_COUNT = 4;
const UUID_VARIANTS = toCount(UUID_VARIANT_COUNT);
const UUID_VARIANT_BASE = 8;

/**
 * Where randomness comes from, such as an SMS code or a new ID. The core never makes its own:
 * the fakes bind a seeded source, and tests a fixed sequence (docs/design/modules/system.md).
 * Implementations give fractions; the rest is worked out from them here.
 */
export abstract class RandomSource {
    /** The next fraction, from 0 up to, but not including, 1. */
    abstract nextFraction(): Fraction;

    /** A whole number from 0 up to, but not including, a limit above 0. */
    wholeBelow(limit: Count): Count {
        if (limit < 1) {
            return refuse("A random number's limit", limit, 'a whole number above 0');
        }
        const fraction = this.nextFraction();
        const whole = Math.floor(fraction * limit);
        return toCount(whole);
    }

    /** Random decimal digits, such as a 6-digit SMS code. */
    digits(length: Count): string {
        const limit = toCount(DECIMAL);
        return Array.from({ length }, () => this.wholeBelow(limit)).join('');
    }

    /** A new ID of a kind: a random UUID in version 4 form. */
    newId<TKind extends string>(kind: TKind): BrandedId<TKind> {
        const limit = toCount(HEX);
        const digits = Array.from({ length: UUID_DIGITS }, (_, index) =>
            this.uuidDigit(index, limit),
        );
        const uuid = digits.join('').replace(UUID_GROUPS, '$1-$2-$3-$4-$5');
        return toBrandedId(kind, uuid);
    }

    private uuidDigit(index: number, limit: Count): string {
        if (index === UUID_VERSION_DIGIT) {
            return '4';
        }
        const value =
            index === UUID_VARIANT_DIGIT
                ? UUID_VARIANT_BASE + this.wholeBelow(UUID_VARIANTS)
                : this.wholeBelow(limit);
        return value.toString(HEX);
    }
}
