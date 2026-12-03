import { refuse } from '../system/validation/refuse';

/** Maps' branded numbers, each made only by a creator that checks it. */

/**
 * A signed distance on a map's flat plane, in metres from its origin: east or south when above 0,
 * west or north when below.
 */
export type OffsetMetres = number & { readonly brand: 'OffsetMetres' };
/** A speed, in metres per second, such as a scooter's. */
export type MetresPerSecond = number & { readonly brand: 'MetresPerSecond' };

/** An offset, which must be a finite number. */
export function toOffsetMetres(value: number): OffsetMetres {
    if (!Number.isFinite(value)) {
        return refuse('An offset', value, 'a finite number of metres');
    }
    return value as OffsetMetres;
}

/** A speed, which must be a finite number above 0. */
export function toMetresPerSecond(value: number): MetresPerSecond {
    if (!(Number.isFinite(value) && value > 0)) {
        return refuse('A speed', value, 'a finite number of metres per second above 0');
    }
    return value as MetresPerSecond;
}
