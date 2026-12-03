import { refuse } from '../validation/refuse';

/** Places' branded numbers, each made only by a creator that checks it. */

/** An angle, such as a latitude or a longitude, in degrees. */
export type Degrees = number & { readonly brand: 'Degrees' };
/** A distance, in metres. */
export type Metres = number & { readonly brand: 'Metres' };

/** An angle, which must be a finite number. */
export function toDegrees(value: number): Degrees {
    if (!Number.isFinite(value)) {
        return refuse('An angle', value, 'a finite number');
    }
    return value as Degrees;
}

/** A distance, which must be a finite number from 0. */
export function toMetres(value: number): Metres {
    if (!(Number.isFinite(value) && value >= 0)) {
        return refuse('A distance', value, 'a finite number from 0');
    }
    return value as Metres;
}
