import { isWhole } from '../math/math';
import { refuse } from '../validation/refuse';

/**
 * Time's branded numbers, each made only by a creator that checks it. Times are whole
 * milliseconds, as the backend's ISO-8601 UTC times are.
 */

/** A moment, as whole milliseconds since the start of 1970, UTC. */
export type EpochMilliseconds = number & { readonly brand: 'EpochMilliseconds' };
/** A length of time, in whole milliseconds. */
export type Milliseconds = number & { readonly brand: 'Milliseconds' };

/** A moment's milliseconds since the start of 1970, UTC, which must be a whole number from 0. */
export function toEpochMilliseconds(value: number): EpochMilliseconds {
    if (!isWhole(value, 0)) {
        return refuse('A moment', value, 'a whole number of milliseconds from 0');
    }
    return value as EpochMilliseconds;
}

/** A length of time in milliseconds, which must be a whole number from 0. */
export function toMilliseconds(value: number): Milliseconds {
    if (!isWhole(value, 0)) {
        return refuse('A length of time', value, 'a whole number of milliseconds from 0');
    }
    return value as Milliseconds;
}
