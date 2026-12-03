import { RandomSource } from '../../../application-core/system/randomness/random-source';
import type { Fraction } from '../../../domain/system/math/math';
import { toFraction } from '../../../domain/system/math/math';

/** Mulberry32's constants. */
const INCREMENT = 0x6d2b79f5;
const FIRST_SHIFT = 15;
const SECOND_SHIFT = 7;
const THIRD_SHIFT = 14;
const SECOND_MULTIPLIER = 61;
/** 2^32, to turn a 32-bit whole number into a fraction. */
const TWO_TO_32 = 4_294_967_296;

/**
 * System's RandomSource while the fakes are bound (docs/design/modules/system.md): Mulberry32,
 * a small, fast generator whose sequence follows from its seed, so a run can be repeated from it.
 * The app seeds it from the device's time as it starts; tests use a fixed sequence instead.
 */
export class SeededRandomSource extends RandomSource {
    private state: number;

    constructor(seed: number) {
        super();
        if (!Number.isSafeInteger(seed)) {
            throw new RangeError(`A random seed must be a whole number, not ${seed}.`);
        }
        this.state = seed >>> 0;
    }

    nextFraction(): Fraction {
        this.state = (this.state + INCREMENT) >>> 0;
        let mixed = this.state;
        mixed = Math.imul(mixed ^ (mixed >>> FIRST_SHIFT), mixed | 1);
        mixed ^= mixed + Math.imul(mixed ^ (mixed >>> SECOND_SHIFT), mixed | SECOND_MULTIPLIER);
        const whole = (mixed ^ (mixed >>> THIRD_SHIFT)) >>> 0;
        return toFraction(whole / TWO_TO_32);
    }
}
