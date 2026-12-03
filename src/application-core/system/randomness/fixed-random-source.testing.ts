import type { Fraction } from '../../../domain/system/math/math';
import { toFraction } from '../../../domain/system/math/math';
import { RandomSource } from './random-source';

/**
 * A random source for tests: it gives a fixed sequence of fractions, starting again from the
 * first when it runs out, so every draw is known.
 */
export class FixedRandomSource extends RandomSource {
    private readonly fractions: readonly Fraction[];
    private drawn = 0;

    /** How many fractions have been drawn. */
    get drawnCount(): number {
        return this.drawn;
    }

    /** A source of these fractions, each from 0 up to 1, in turn. There must be one at least. */
    constructor(fractions: readonly number[]) {
        super();
        if (fractions.length === 0) {
            throw new RangeError('A fixed random source needs a fraction at least.');
        }
        this.fractions = fractions.map(toFraction);
    }

    nextFraction(): Fraction {
        const fraction = this.fractions[this.drawn % this.fractions.length]!;
        this.drawn += 1;
        return fraction;
    }
}
